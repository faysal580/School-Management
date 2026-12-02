insert into public.tenant_memberships (tenant_id, user_id, role_id, branch_id, member_type, status)
values (
  '11111111-1111-4111-8111-111111111111',
  '<YOUR_AUTH_USER_UUID>',
  '22222222-2222-4222-8222-222222222201',
  '33333333-3333-4333-8333-333333333301',
  'admin',
  'Active'
)
on conflict (tenant_id, user_id) do update
set role_id = excluded.role_id, status = 'Active';