alter table if exists public.users
add column if not exists reset_password_code int default null,
add column if not exists sign_in_code int default null,
add column if not exists reset_code_expiration timestamptz not null default now(),
add column if not exists sign_in_code_expiration timestamptz not null default now();