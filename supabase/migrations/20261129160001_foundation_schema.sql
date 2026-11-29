-- JCI Davao Connect: Phase 1 foundation schema.
-- Tables only. Functions, seed data, triggers and RLS follow in later migrations.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.membership_class as enum ('active_member', 'alumni', 'associate_member');
create type public.account_status as enum ('active', 'suspended', 'inactive');
create type public.request_status as enum ('pending', 'approved', 'rejected');
create type public.admin_year_status as enum ('planned', 'current', 'archived');

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Chapters (multi-chapter ready; exactly one row is the home chapter)
-- ---------------------------------------------------------------------------
create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  location text,
  is_home boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index chapters_single_home on public.chapters (is_home) where is_home;
create trigger chapters_updated_at before update on public.chapters
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Administrative years
-- ---------------------------------------------------------------------------
create table public.administrative_years (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete restrict,
  year integer not null check (year between 2000 and 2200),
  label text not null,
  starts_on date not null,
  ends_on date not null,
  status public.admin_year_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on > starts_on),
  unique (chapter_id, year)
);
-- Only one current administration per chapter.
create unique index administrative_years_single_current
  on public.administrative_years (chapter_id) where status = 'current';
create trigger administrative_years_updated_at before update on public.administrative_years
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users, created only by the server on approval)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  chapter_id uuid not null references public.chapters (id) on delete restrict,
  first_name text not null check (char_length(first_name) between 1 and 80),
  middle_name text check (char_length(middle_name) <= 80),
  last_name text not null check (char_length(last_name) between 1 and 80),
  email text not null check (email = lower(email)),
  contact_number text,
  membership_class public.membership_class not null,
  status public.account_status not null default 'active',
  year_joined integer check (year_joined between 1900 and 2200),
  professional_background text check (char_length(professional_background) <= 500),
  bio text check (char_length(bio) <= 1000),
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  avatar_path text,
  -- Per-field opt-in visibility for the member directory.
  visibility jsonb not null default '{"contact_number": false, "email": false, "professional_background": true, "skills": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (email);
create index profiles_status_idx on public.profiles (status);
create index profiles_class_idx on public.profiles (membership_class);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RBAC
-- ---------------------------------------------------------------------------
create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z_]+$'),
  name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role_id, permission_key)
);

-- Administrative responsibilities. A null administrative_year_id means the
-- assignment is not tied to a term (e.g. Super Administrator). Year-scoped
-- assignments only grant permissions while their year is the current one.
-- Rows are revoked, never deleted, to preserve history.
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  role_id uuid not null references public.roles (id) on delete restrict,
  administrative_year_id uuid references public.administrative_years (id) on delete restrict,
  assigned_by uuid references public.profiles (id) on delete set null,
  assigned_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references public.profiles (id) on delete set null
);
create unique index user_roles_active_unique
  on public.user_roles (
    user_id, role_id,
    coalesce(administrative_year_id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) where revoked_at is null;
create index user_roles_user_idx on public.user_roles (user_id) where revoked_at is null;

-- ---------------------------------------------------------------------------
-- Account requests (public submissions; no client access, see RLS)
-- ---------------------------------------------------------------------------
create table public.account_requests (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 80),
  middle_name text check (char_length(middle_name) <= 80),
  last_name text not null check (char_length(last_name) between 1 and 80),
  email text not null check (email = lower(email) and char_length(email) <= 254),
  contact_number text not null check (char_length(contact_number) between 5 and 30),
  requested_class public.membership_class not null,
  year_joined integer check (year_joined between 1900 and 2200),
  professional_background text check (char_length(professional_background) <= 500),
  reason text not null check (char_length(reason) between 10 and 1000),
  status public.request_status not null default 'pending',
  assigned_class public.membership_class,
  internal_remarks text check (char_length(internal_remarks) <= 2000),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  profile_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One open request per email address.
create unique index account_requests_one_pending_per_email
  on public.account_requests (email) where status = 'pending';
create index account_requests_status_idx on public.account_requests (status, created_at desc);
create trigger account_requests_updated_at before update on public.account_requests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Audit log (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

-- ---------------------------------------------------------------------------
-- Notifications (in-app)
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Rate limiting for public operations (service role only)
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
