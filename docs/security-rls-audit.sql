-- NGD Academy Supabase security audit (READ ONLY)
-- Run each query in Supabase SQL Editor and review the output.
-- Do not paste service-role keys or user data into public issues/chats.

-- 1) Is Row Level Security enabled on every public table?
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 2) Which RLS policies exist, for which roles and commands?
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3) Table privileges granted to anon/authenticated.
-- Expected: anon should have no access to private portal tables.
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type;

-- 4) Public functions, security mode, and execute privileges.
-- Pay special attention to SECURITY DEFINER functions such as admin_list_auth_users.
select n.nspname as schema_name,
       p.proname as function_name,
       p.prosecdef as security_definer,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.proacl as execute_acl
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 5) Definition of the admin user-list function, if present.
select pg_get_functiondef(p.oid) as function_definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'admin_list_auth_users';

-- 6) Tables without RLS (should normally return no private tables).
select schemaname, tablename
from pg_tables
where schemaname = 'public'
  and rowsecurity = false
order by tablename;
