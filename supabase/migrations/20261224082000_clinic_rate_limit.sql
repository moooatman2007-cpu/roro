create table if not exists public.clinic_rate_limits (
  client_hash text primary key check (client_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.clinic_rate_limits enable row level security;
revoke all on table public.clinic_rate_limits from public, anon, authenticated;

create or replace function public.consume_clinic_rate_limit(
  p_client_hash text,
  p_window_seconds integer default 600,
  p_max_requests integer default 30
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_request_count integer;
begin
  if p_client_hash is null
     or p_client_hash !~ '^[0-9a-f]{64}$'
     or p_window_seconds < 1
     or p_window_seconds > 3600
     or p_max_requests < 1
     or p_max_requests > 1000 then
    raise exception 'invalid rate limit parameters';
  end if;

  insert into public.clinic_rate_limits as current_row (
    client_hash, window_started_at, request_count, updated_at
  )
  values (p_client_hash, pg_catalog.now(), 1, pg_catalog.now())
  on conflict (client_hash) do update
  set
    window_started_at = case
      when current_row.window_started_at
        + pg_catalog.make_interval(secs => p_window_seconds) <= pg_catalog.now()
      then pg_catalog.now()
      else current_row.window_started_at
    end,
    request_count = case
      when current_row.window_started_at
        + pg_catalog.make_interval(secs => p_window_seconds) <= pg_catalog.now()
      then 1
      else current_row.request_count + 1
    end,
    updated_at = pg_catalog.now()
  returning request_count into v_request_count;

  if pg_catalog.random() < 0.01 then
    delete from public.clinic_rate_limits
    where updated_at < pg_catalog.now() - interval '24 hours';
  end if;

  return v_request_count <= p_max_requests;
end;
$function$;

revoke all on function public.consume_clinic_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_clinic_rate_limit(text, integer, integer)
  to service_role;
