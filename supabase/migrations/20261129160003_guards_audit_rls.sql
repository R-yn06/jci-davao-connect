-- Integrity guards, audit triggers and Row Level Security for Phase 1 tables.
--
-- Conventions
--  * auth.uid() is null for trusted backend contexts (service role, migrations).
--    Guards below only constrain end-user sessions (uid is not null).
--  * Policies wrap helper calls in (select ...) so Postgres evaluates them once
--    per statement instead of once per row.

-- ---------------------------------------------------------------------------
-- Audit: append-only table + generic row-change trigger
-- ---------------------------------------------------------------------------
create function public.audit_logs_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only';
end;
$$;

create trigger audit_logs_no_update_delete
  before update or delete on public.audit_logs
  for each row execute function public.audit_logs_immutable();
create trigger audit_logs_no_truncate
  before truncate on public.audit_logs
  for each statement execute function public.audit_logs_immutable();

create function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_j jsonb;
  old_j jsonb;
  diff jsonb;
  ent_id text;
begin
  if tg_op = 'INSERT' then
    new_j := to_jsonb(new);
    diff := new_j;
    ent_id := new_j ->> 'id';
  elsif tg_op = 'UPDATE' then
    new_j := to_jsonb(new);
    old_j := to_jsonb(old);
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('from', old_j -> n.key, 'to', n.value)), '{}'::jsonb)
      into diff
      from jsonb_each(new_j) n
     where n.key <> 'updated_at' and (old_j -> n.key) is distinct from n.value;
    if diff = '{}'::jsonb then
      return new;
    end if;
    ent_id := new_j ->> 'id';
  else
    old_j := to_jsonb(old);
    diff := old_j;
    ent_id := old_j ->> 'id';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, ent_id, diff);

  return coalesce(new, old);
end;
$$;

create trigger profiles_audit after insert or update or delete on public.profiles
  for each row execute function public.audit_row_change();
create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function public.audit_row_change();
create trigger administrative_years_audit after insert or update or delete on public.administrative_years
  for each row execute function public.audit_row_change();
create trigger chapters_audit after insert or update or delete on public.chapters
  for each row execute function public.audit_row_change();
create trigger account_requests_audit after update or delete on public.account_requests
  for each row execute function public.audit_row_change();

-- ---------------------------------------------------------------------------
-- Guard: protected profile columns
-- ---------------------------------------------------------------------------
create function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.has_permission('users.manage') then
    if new.id is distinct from old.id
       or new.email is distinct from old.email
       or new.membership_class is distinct from old.membership_class
       or new.status is distinct from old.status
       or new.chapter_id is distinct from old.chapter_id then
      raise exception 'Not permitted to change protected profile fields'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Guard: role assignment (prevents privilege escalation)
--  * Only users.manage holders may assign or revoke.
--  * A user can only grant a role whose permissions they already hold.
--  * Assignments may only be revoked, never re-pointed or deleted.
-- ---------------------------------------------------------------------------
create function public.guard_user_roles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if not public.has_permission('users.manage') then
    raise exception 'Not permitted to manage roles' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if exists (
      select 1
      from public.role_permissions rp
      where rp.role_id = new.role_id
        and rp.permission_key not in (select public.my_permissions())
    ) then
      raise exception 'Cannot grant a role with permissions you do not hold'
        using errcode = '42501';
    end if;
    new.assigned_by := auth.uid();
    new.assigned_at := now();
    new.revoked_at := null;
    new.revoked_by := null;
  else
    if new.user_id is distinct from old.user_id
       or new.role_id is distinct from old.role_id
       or new.administrative_year_id is distinct from old.administrative_year_id
       or new.assigned_by is distinct from old.assigned_by
       or new.assigned_at is distinct from old.assigned_at then
      raise exception 'Role assignments can only be revoked' using errcode = '42501';
    end if;
    if old.revoked_at is not null then
      raise exception 'Assignment already revoked' using errcode = '42501';
    end if;
    new.revoked_at := coalesce(new.revoked_at, now());
    new.revoked_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger user_roles_guard before insert or update on public.user_roles
  for each row execute function public.guard_user_roles();

-- Role assignments are never deleted from end-user sessions.
create function public.deny_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    raise exception 'Deleting records is not permitted' using errcode = '42501';
  end if;
  return old;
end;
$$;
create trigger user_roles_no_delete before delete on public.user_roles
  for each row execute function public.deny_delete();

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
revoke all on public.account_requests from anon, authenticated;
revoke all on public.rate_limits from anon, authenticated;
revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;
grant select on public.account_requests to authenticated;

revoke all on public.profiles, public.chapters, public.administrative_years,
  public.permissions, public.roles, public.role_permissions, public.user_roles,
  public.notifications from anon;
revoke insert, delete on public.profiles from authenticated;
revoke insert, update, delete on public.permissions, public.roles, public.role_permissions from authenticated;
revoke delete on public.chapters, public.administrative_years, public.user_roles from authenticated;

-- Profiles: self-service columns plus admin-managed ones (the guard trigger
-- decides who may change the protected ones). Email stays in sync with auth
-- and is therefore server-only.
revoke update on public.profiles from authenticated;
grant update (first_name, middle_name, last_name, contact_number, year_joined,
              professional_background, bio, skills, interests, avatar_path,
              visibility, membership_class, status) on public.profiles to authenticated;

-- Notifications: users may only mark their own as read.
revoke insert, update, delete on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.chapters enable row level security;
alter table public.administrative_years enable row level security;
alter table public.profiles enable row level security;
alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.account_requests enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.rate_limits enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.has_permission('users.manage'))
    or (select public.has_permission('membership.review'))
  );
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.is_active_user()))
  with check (id = (select auth.uid()));
create policy profiles_update_admin on public.profiles for update to authenticated
  using ((select public.has_permission('users.manage')))
  with check ((select public.has_permission('users.manage')));

-- chapters
create policy chapters_select on public.chapters for select to authenticated
  using ((select public.is_active_user()));
create policy chapters_insert on public.chapters for insert to authenticated
  with check ((select public.has_permission('chapters.manage')));
create policy chapters_update on public.chapters for update to authenticated
  using ((select public.has_permission('chapters.manage')))
  with check ((select public.has_permission('chapters.manage')));

-- administrative years
create policy admin_years_select on public.administrative_years for select to authenticated
  using ((select public.is_active_user()));
create policy admin_years_insert on public.administrative_years for insert to authenticated
  with check ((select public.has_permission('settings.manage')));
create policy admin_years_update on public.administrative_years for update to authenticated
  using ((select public.has_permission('settings.manage')))
  with check ((select public.has_permission('settings.manage')));

-- RBAC reference tables are read-only to clients
create policy permissions_select on public.permissions for select to authenticated
  using ((select public.is_active_user()));
create policy roles_select on public.roles for select to authenticated
  using ((select public.is_active_user()));
create policy role_permissions_select on public.role_permissions for select to authenticated
  using ((select public.is_active_user()));

-- user_roles
create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_permission('users.manage')));
create policy user_roles_insert on public.user_roles for insert to authenticated
  with check ((select public.has_permission('users.manage')));
create policy user_roles_update on public.user_roles for update to authenticated
  using ((select public.has_permission('users.manage')))
  with check ((select public.has_permission('users.manage')));

-- account_requests: read-only for reviewers. Submission, approval and
-- rejection run on the server with the service role (see server actions).
create policy account_requests_select on public.account_requests for select to authenticated
  using ((select public.has_permission('membership.review')));

-- audit_logs
create policy audit_logs_select on public.audit_logs for select to authenticated
  using ((select public.has_permission('audit.view')));

-- notifications
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- rate_limits: RLS on, no policies, no grants. Service role only.
