-- Minimal stand-in for Supabase's auth schema and roles, so the migration can
-- run in an in-memory Postgres (PGlite) during tests.
create schema auth;
create table auth.users (id uuid primary key, phone text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
