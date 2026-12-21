
-- RPC function to update user roles in one transaction for atomicity

create or replace function public.update_user_roles(
    new_user_roles jsonb
)
returns void
language plpgsql
set search_path = ''
security invoker
as $$
begin
    update public.user_roles u
    set role_id = x.new_role_id
    from jsonb_to_recordset(new_user_roles) as x(user_id uuid, new_role_id uuid)
    where u.user_id = x.user_id;

end;
$$;

revoke execute on function public.update_user_roles(jsonb) from public, anon, service_role;
grant execute on function public.update_user_roles(jsonb) to authenticated;