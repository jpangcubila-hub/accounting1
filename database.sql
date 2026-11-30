-- Forms Management System - Supabase PostgreSQL Schema
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text,
  role text default 'staff',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists disbursement_vouchers (
  id uuid primary key default gen_random_uuid(),
  dv_no text unique not null,
  date date,
  payee text not null,
  address text,
  particulars text,
  amount numeric(12,2) default 0,
  payment_details text,
  prepared_by text,
  checked_by text,
  approved_by text,
  received_by text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists purchase_requests (
  id uuid primary key default gen_random_uuid(),
  pr_no text unique not null,
  date date,
  department text,
  requested_by text,
  approved_by text,
  purpose text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists purchase_request_items (
  id uuid primary key default gen_random_uuid(),
  pr_id uuid references purchase_requests(id) on delete cascade,
  description text,
  unit text,
  quantity numeric(10,2) default 0,
  estimated_unit_cost numeric(12,2) default 0,
  estimated_total_cost numeric(12,2) default 0
);

create table if not exists purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_no text unique not null,
  date date,
  supplier_name text,
  supplier_address text,
  supplier_contact text,
  mode_of_procurement text,
  place_of_delivery text,
  delivery_date date,
  payment_terms text,
  amount_in_words text,
  prepared_by text,
  approved_by text,
  supplier_conformity text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  po_id uuid references purchase_orders(id) on delete cascade,
  description text,
  unit text,
  quantity numeric(10,2) default 0,
  unit_price numeric(12,2) default 0,
  total_price numeric(12,2) default 0
);

alter table disbursement_vouchers enable row level security;
alter table purchase_requests enable row level security;
alter table purchase_request_items enable row level security;
alter table purchase_orders enable row level security;
alter table purchase_order_items enable row level security;

drop policy if exists "auth users full access dv" on disbursement_vouchers;
create policy "auth users full access dv" on disbursement_vouchers for all using (auth.role()='authenticated');
drop policy if exists "auth users full access pr" on purchase_requests;
create policy "auth users full access pr" on purchase_requests for all using (auth.role()='authenticated');
drop policy if exists "auth users full access pri" on purchase_request_items;
create policy "auth users full access pri" on purchase_request_items for all using (auth.role()='authenticated');
drop policy if exists "auth users full access po" on purchase_orders;
create policy "auth users full access po" on purchase_orders for all using (auth.role()='authenticated');
drop policy if exists "auth users full access poi" on purchase_order_items;
create policy "auth users full access poi" on purchase_order_items for all using (auth.role()='authenticated');

-- Settings and authenticated account management.
alter table public.profiles
  add column if not exists active boolean not null default true;

alter table public.profiles enable row level security;

create or replace function public.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and active = true
  );
$$;

revoke all on function public.current_user_is_admin() from public;
grant execute on function public.current_user_is_admin() to authenticated;

drop policy if exists "profiles visible to self or admins" on public.profiles;
create policy "profiles visible to self or admins" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.current_user_is_admin());

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "profiles admin insert" on public.profiles;
create policy "profiles admin insert" on public.profiles
  for insert to authenticated
  with check (public.current_user_is_admin());

drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles
  for update to authenticated
  using (public.current_user_is_admin())
  with check (public.current_user_is_admin());

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

create or replace function public.admin_update_profile(
  p_profile_id uuid,
  p_role text,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.current_user_is_admin() then
    raise exception 'Administrator access is required.';
  end if;
  if p_role is null or p_role not in ('admin', 'staff', 'approver') then
    raise exception 'Invalid user role.';
  end if;
  if exists (
    select 1 from public.profiles
    where id = p_profile_id and role = 'admin' and active = true
  ) and (p_role <> 'admin' or not p_active) and not exists (
    select 1 from public.profiles
    where id <> p_profile_id and role = 'admin' and active = true
  ) then
    raise exception 'At least one active administrator must remain.';
  end if;
  update public.profiles
  set role = p_role, active = p_active, updated_at = now()
  where id = p_profile_id;
  if not found then
    raise exception 'User profile not found.';
  end if;
end;
$$;

revoke all on function public.admin_update_profile(uuid, text, boolean) from public;
grant execute on function public.admin_update_profile(uuid, text, boolean) to authenticated;

create or replace function public.handle_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.profiles (id, email, full_name, role, active, created_at, updated_at)
    values (
      new.id,
      new.email,
      coalesce(new.raw_user_meta_data->>'full_name', ''),
      'staff',
      true,
      now(),
      now()
    )
    on conflict (id) do nothing;
  else
    update public.profiles
    set email = new.email, updated_at = now()
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_profile_created on auth.users;
drop trigger if exists on_auth_user_profile_email_updated on auth.users;
create trigger on_auth_user_profile_created
  after insert on auth.users
  for each row execute function public.handle_auth_user_profile();
create trigger on_auth_user_profile_email_updated
  after update of email on auth.users
  for each row execute function public.handle_auth_user_profile();

create table if not exists public.system_settings (
  id text primary key check (id = 'global'),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.system_settings enable row level security;
drop policy if exists "settings readable by authenticated users" on public.system_settings;
create policy "settings readable by authenticated users" on public.system_settings
  for select to authenticated using (true);
drop policy if exists "settings writable by admins" on public.system_settings;
create policy "settings writable by admins" on public.system_settings
  for all to authenticated
  using (public.current_user_is_admin())
  with check (public.current_user_is_admin());
revoke all on public.system_settings from anon, authenticated;
grant select, insert, update on public.system_settings to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('organization-assets', 'organization-assets', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "organization logos are publicly readable" on storage.objects;
create policy "organization logos are publicly readable" on storage.objects
  for select to public using (bucket_id = 'organization-assets');
drop policy if exists "admins upload organization logos" on storage.objects;
create policy "admins upload organization logos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'organization-assets' and public.current_user_is_admin());
drop policy if exists "admins update organization logos" on storage.objects;
create policy "admins update organization logos" on storage.objects
  for update to authenticated
  using (bucket_id = 'organization-assets' and public.current_user_is_admin())
  with check (bucket_id = 'organization-assets' and public.current_user_is_admin());
drop policy if exists "admins delete organization logos" on storage.objects;
create policy "admins delete organization logos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'organization-assets' and public.current_user_is_admin());

drop policy if exists "users upload their own profile photos" on storage.objects;
create policy "users upload their own profile photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'organization-assets'
    and storage.foldername(name) = array['user-avatars', auth.uid()::text]
  );
drop policy if exists "users update their own profile photos" on storage.objects;
create policy "users update their own profile photos" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'organization-assets'
    and storage.foldername(name) = array['user-avatars', auth.uid()::text]
  )
  with check (
    bucket_id = 'organization-assets'
    and storage.foldername(name) = array['user-avatars', auth.uid()::text]
  );

-- Bootstrap: create the first Auth user, then promote that user's profile in the SQL editor:
-- update public.profiles set role = 'admin' where email = lower('admin@example.com');
