-- 0003: let a team member remove an employee.
-- Run once in the Supabase SQL editor (after 0001 and 0002).
--
-- Their subscriptions stay (they just show "No employee assigned": subscriptions.employee_id is
-- set to null). Their past requests are deleted with them. Anyone with a request that is still
-- waiting (pending or approved) cannot be removed until it is handled.
create or replace function public.remove_employee(p_id text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_name text;
begin
  perform public._require_member();
  select name into v_name from employees where id = p_id for update;
  if not found then
    raise exception 'employee_not_found';
  end if;
  if exists (select 1 from requests where employee_id = p_id and status in ('pending', 'approved')) then
    raise exception 'employee_has_open_requests';
  end if;
  delete from employees where id = p_id;
  perform public._log('employee.removed', format('Removed %s from the team', v_name));
end;
$$;
revoke all on function public.remove_employee(text) from public, anon;
grant execute on function public.remove_employee(text) to authenticated;
