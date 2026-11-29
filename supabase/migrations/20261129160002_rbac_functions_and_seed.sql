-- RBAC helper functions and system seed (permissions, roles, home chapter).
-- This is configuration, not demonstration data.

-- ---------------------------------------------------------------------------
-- Home chapter
-- ---------------------------------------------------------------------------
insert into public.chapters (name, slug, location, is_home)
values ('JCI Davao', 'jci-davao', 'Davao City, Philippines', true);

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------
insert into public.permissions (key, description) values
  ('admin.access', 'Open the BOD Management Portal'),
  ('events.view', 'View events'),
  ('events.create', 'Create events'),
  ('events.edit', 'Edit events'),
  ('events.publish', 'Publish events'),
  ('events.approve', 'Approve submitted events'),
  ('projects.view', 'View projects'),
  ('projects.create', 'Create projects'),
  ('projects.edit', 'Edit any project'),
  ('projects.manage_assigned', 'Manage projects the user chairs'),
  ('projects.approve', 'Approve projects and accomplishment reports'),
  ('opportunities.view', 'View opportunities'),
  ('opportunities.publish', 'Publish opportunities and rallies'),
  ('opportunities.manage', 'Review opportunity applications'),
  ('trainings.view', 'View trainings'),
  ('trainings.manage', 'Manage trainings and attendance'),
  ('meetings.view', 'View released meeting records'),
  ('meetings.manage', 'Manage meeting records'),
  ('meetings.view_confidential', 'View unreleased or confidential BOD meeting records'),
  ('announcements.view', 'View announcements'),
  ('announcements.publish', 'Create and publish announcements'),
  ('chapters.manage', 'Manage sister chapter records'),
  ('documents.view', 'View general documents'),
  ('documents.upload', 'Upload documents'),
  ('documents.approve', 'Approve and release documents'),
  ('documents.view_restricted', 'View restricted documents'),
  ('finance.view', 'View financial records'),
  ('finance.manage', 'Create and edit financial records'),
  ('reports.view', 'View impact reports'),
  ('membership.review', 'Review account requests'),
  ('users.manage', 'Manage users, memberships and roles'),
  ('audit.view', 'View audit logs'),
  ('settings.manage', 'Manage system settings and administrative years');

-- ---------------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------------
insert into public.roles (key, name, description) values
  ('super_admin', 'Super Administrator', 'Full system access'),
  ('local_president', 'Local Organization President', 'Chief officer of the chapter'),
  ('executive_officer', 'Executive Officer', 'Executive Vice Presidents and equivalent officers'),
  ('secretary_general', 'Secretary General', 'Manages meeting records and documents'),
  ('treasurer', 'Treasurer', 'Manages financial records'),
  ('board_director', 'Board of Directors', 'Member of the Board of Directors'),
  ('committee_chair', 'Committee Chairperson', 'Chairs a committee'),
  ('project_chair', 'Project Chairperson', 'Chairs a project'),
  ('regular_member', 'Regular Member', 'Baseline permissions for active members'),
  ('alumni', 'Alumni', 'Baseline permissions for alumni'),
  ('associate_member', 'Associate Member', 'Baseline permissions for associate members');

-- Role to permission mapping.
create temporary table _grants (role_key text, permission_key text);

-- Baseline view permissions shared by every member class.
insert into _grants
select r, p
from unnest(array['regular_member', 'alumni', 'associate_member']) as r,
     unnest(array['events.view', 'projects.view', 'opportunities.view', 'trainings.view',
                  'meetings.view', 'announcements.view', 'documents.view']) as p;

-- Everything for the Super Administrator and the President.
insert into _grants
select r, key from public.permissions, unnest(array['super_admin', 'local_president']) as r;

-- BOD baseline: every BOD-type role gets these.
insert into _grants
select r, p
from unnest(array['executive_officer', 'secretary_general', 'treasurer', 'board_director',
                  'committee_chair', 'project_chair']) as r,
     unnest(array['admin.access', 'events.view', 'projects.view', 'opportunities.view',
                  'trainings.view', 'meetings.view', 'announcements.view', 'documents.view',
                  'reports.view']) as p;

insert into _grants
select 'executive_officer', p from unnest(array[
  'events.create', 'events.edit', 'events.publish', 'events.approve',
  'projects.create', 'projects.edit', 'projects.approve',
  'opportunities.publish', 'opportunities.manage', 'trainings.manage',
  'meetings.manage', 'meetings.view_confidential', 'announcements.publish',
  'chapters.manage', 'documents.upload', 'documents.approve', 'documents.view_restricted',
  'membership.review']) as p;

insert into _grants
select 'secretary_general', p from unnest(array[
  'meetings.manage', 'meetings.view_confidential', 'documents.upload',
  'documents.approve', 'documents.view_restricted', 'announcements.publish',
  'membership.review']) as p;

insert into _grants
select 'treasurer', p from unnest(array['finance.view', 'finance.manage']) as p;

insert into _grants
select 'board_director', p from unnest(array[
  'events.create', 'events.edit', 'projects.create', 'opportunities.publish',
  'meetings.view_confidential', 'documents.upload']) as p;

insert into _grants
select 'committee_chair', p from unnest(array[
  'events.create', 'projects.create', 'opportunities.publish', 'documents.upload']) as p;

insert into _grants
select 'project_chair', p from unnest(array[
  'projects.manage_assigned', 'opportunities.publish', 'documents.upload']) as p;

insert into public.role_permissions (role_id, permission_key)
select r.id, g.permission_key
from _grants g join public.roles r on r.key = g.role_key
on conflict do nothing;

drop table _grants;

-- ---------------------------------------------------------------------------
-- Context helpers
-- ---------------------------------------------------------------------------
create function public.current_admin_year_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select ay.id
  from public.administrative_years ay
  join public.chapters c on c.id = ay.chapter_id and c.is_home
  where ay.status = 'current'
  limit 1;
$$;

-- Permissions of the calling user. Empty unless the profile is active.
-- Two sources: administrative role assignments (current term or term-less)
-- and the baseline role implied by the membership classification.
create function public.my_permissions()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select rp.permission_key
  from public.profiles p
  join public.user_roles ur
    on ur.user_id = p.id
   and ur.revoked_at is null
   and (ur.administrative_year_id is null
        or ur.administrative_year_id = public.current_admin_year_id())
  join public.role_permissions rp on rp.role_id = ur.role_id
  where p.id = auth.uid() and p.status = 'active'
  union
  select rp.permission_key
  from public.profiles p
  join public.roles r on r.key = case p.membership_class
    when 'active_member' then 'regular_member'
    when 'alumni' then 'alumni'
    else 'associate_member' end
  join public.role_permissions rp on rp.role_id = r.id
  where p.id = auth.uid() and p.status = 'active';
$$;

create function public.has_permission(perm text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.my_permissions() mp where mp = perm);
$$;

create function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and status = 'active'
  );
$$;

-- ---------------------------------------------------------------------------
-- Server-only helpers (service role)
-- ---------------------------------------------------------------------------
create function public.log_audit(
  p_actor uuid, p_action text, p_entity_type text, p_entity_id text, p_details jsonb default '{}'
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (p_actor, p_action, p_entity_type, p_entity_id, coalesce(p_details, '{}'::jsonb));
$$;

-- Fixed-window rate limiter. Returns true when the call is allowed.
create function public.rate_limit_hit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  n integer;
begin
  insert into public.rate_limits (key, window_start, hits) values (p_key, w, 1)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into n;
  delete from public.rate_limits where window_start < now() - interval '1 day';
  return n <= p_max;
end;
$$;

-- Lock down execution. Supabase grants EXECUTE to anon/authenticated by default.
revoke all on function public.log_audit(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.my_permissions() from public, anon;
revoke all on function public.has_permission(text) from public, anon;
revoke all on function public.is_active_user() from public, anon;
revoke all on function public.current_admin_year_id() from public, anon;
grant execute on function public.log_audit(uuid, text, text, text, jsonb) to service_role;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant execute on function public.my_permissions() to authenticated, service_role;
grant execute on function public.has_permission(text) to authenticated, service_role;
grant execute on function public.is_active_user() to authenticated, service_role;
grant execute on function public.current_admin_year_id() to authenticated, service_role;
