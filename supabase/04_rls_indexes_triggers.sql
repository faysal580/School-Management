-- ============================================================================
-- SCHOOL360 EIMS — 04: RLS (all tables), permissions, indexes, triggers
-- Run order: 01 schema -> 02 seed -> 03 membership -> 04 THIS FILE
-- (Or run this right after the schema; order with seed does not matter in SQL Editor.)
-- ============================================================================

-- 0. Link memberships to Supabase Auth users
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fk_membership_auth_user') then
    alter table public.tenant_memberships
      add constraint fk_membership_auth_user
      foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
end $$;

-- 1. Helper functions ---------------------------------------------------------
create or replace function public.is_tenant_member(target_tenant_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.tenant_memberships tm
    where tm.tenant_id = target_tenant_id
      and tm.user_id = auth.uid()
      and tm.status = 'Active'
  );
$$;

-- Permission check against roles.permissions (["*"], ["fees.*"], ["fees.view"])
create or replace function public.has_permission(target_tenant_id uuid, perm text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.tenant_memberships tm
    join public.roles r on r.id = tm.role_id
    where tm.tenant_id = target_tenant_id
      and tm.user_id = auth.uid()
      and tm.status = 'Active'
      and (
        r.permissions ? '*'
        or r.permissions ? perm
        or r.permissions ? (split_part(perm, '.', 1) || '.*')
      )
  );
$$;

revoke execute on function public.is_tenant_member(uuid) from public, anon;
revoke execute on function public.has_permission(uuid, text) from public, anon;
grant execute on function public.is_tenant_member(uuid) to authenticated;
grant execute on function public.has_permission(uuid, text) to authenticated;

-- 2. RLS on EVERY table that has tenant_id + tenant index ---------------------
drop policy if exists "tenant_isolation_select" on public.students;
drop policy if exists "tenant_isolation_insert" on public.students;
drop policy if exists "tenant_isolation_update" on public.students;
drop policy if exists "tenant_isolation_delete" on public.students;

do $$
declare t record;
begin
  for t in
    select c.table_name
    from information_schema.columns c
    join information_schema.tables tb
      on tb.table_schema = c.table_schema and tb.table_name = c.table_name
     and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public'
      and c.column_name = 'tenant_id'
      and c.table_name <> 'tenant_memberships'
  loop
    execute format('alter table public.%I enable row level security', t.table_name);
    execute format('drop policy if exists tenant_isolation on public.%I', t.table_name);
    execute format(
      'create policy tenant_isolation on public.%I for all to authenticated
         using (public.is_tenant_member(tenant_id))
         with check (public.is_tenant_member(tenant_id))', t.table_name);
    execute format('create index if not exists %I on public.%I (tenant_id)',
                   left('idx_' || t.table_name || '_tenant', 63), t.table_name);
  end loop;
end $$;

-- 3. Special tables -----------------------------------------------------------
-- tenants: members read, admins update
alter table public.tenants enable row level security;
drop policy if exists tenants_select on public.tenants;
drop policy if exists tenants_update on public.tenants;
create policy tenants_select on public.tenants for select to authenticated
  using (public.is_tenant_member(id));
create policy tenants_update on public.tenants for update to authenticated
  using (public.has_permission(id, '*')) with check (public.has_permission(id, '*'));

-- tenant_memberships: see own row, admins manage all
alter table public.tenant_memberships enable row level security;
drop policy if exists memberships_select on public.tenant_memberships;
drop policy if exists memberships_admin_write on public.tenant_memberships;
create policy memberships_select on public.tenant_memberships for select to authenticated
  using (user_id = auth.uid() or public.has_permission(tenant_id, '*'));
create policy memberships_admin_write on public.tenant_memberships for all to authenticated
  using (public.has_permission(tenant_id, '*')) with check (public.has_permission(tenant_id, '*'));

-- Payment gateway secrets: admins only
drop policy if exists tenant_isolation on public.gateway_stores;
drop policy if exists gateway_admin_only on public.gateway_stores;
create policy gateway_admin_only on public.gateway_stores for all to authenticated
  using (public.has_permission(tenant_id, '*')) with check (public.has_permission(tenant_id, '*'));

-- Audit / login logs: read-only for admins (writes come from triggers / service role)
drop policy if exists tenant_isolation on public.audit_trails;
drop policy if exists audit_admin_read on public.audit_trails;
create policy audit_admin_read on public.audit_trails for select to authenticated
  using (public.has_permission(tenant_id, '*'));

drop policy if exists tenant_isolation on public.login_histories;
drop policy if exists login_admin_read on public.login_histories;
create policy login_admin_read on public.login_histories for select to authenticated
  using (public.has_permission(tenant_id, '*'));

-- Shared geo reference data (no tenant_id): read-only for logged-in users
do $$
declare t text;
begin
  foreach t in array array['divisions','districts','upazilas','post_offices'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists geo_read on public.%I', t);
    execute format('create policy geo_read on public.%I for select to authenticated using (true)', t);
  end loop;
end $$;

-- 4. updated_at triggers ------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t record;
begin
  for t in
    select c.table_name from information_schema.columns c
    join information_schema.tables tb
      on tb.table_schema = c.table_schema and tb.table_name = c.table_name
     and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'updated_at'
  loop
    execute format('drop trigger if exists trg_set_updated_at on public.%I', t.table_name);
    execute format(
      'create trigger trg_set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t.table_name);
  end loop;
end $$;

-- 5. Performance indexes for the busiest queries ------------------------------
create index if not exists idx_enroll_lookup
  on public.student_enrollments (tenant_id, year, class_id, section_id);
create index if not exists idx_enroll_student on public.student_enrollments (student_id);
create index if not exists idx_attendance_date
  on public.student_attendance_records (tenant_id, attendance_date);
create index if not exists idx_attendance_student
  on public.student_attendance_records (student_id, attendance_date);
create index if not exists idx_fee_coll_date on public.fee_collections (tenant_id, collection_date);
create index if not exists idx_fee_coll_student on public.fee_collections (student_id, year);
create index if not exists idx_fee_items_coll on public.fee_collection_items (collection_id);
create index if not exists idx_fee_alloc_lookup
  on public.fee_allocations (tenant_id, year, class_id);
create index if not exists idx_marks_exam on public.student_marks (tenant_id, exam_id);
create index if not exists idx_marks_student on public.student_marks (student_id);
create index if not exists idx_results_exam on public.exam_results (tenant_id, exam_id);
create index if not exists idx_sms_logs_sent on public.sms_logs (tenant_id, sent_at desc);
create index if not exists idx_staff_att_date
  on public.staff_attendance_records (tenant_id, attendance_date);
create index if not exists idx_membership_user on public.tenant_memberships (user_id);
create index if not exists idx_students_name on public.students (tenant_id, name_en);
