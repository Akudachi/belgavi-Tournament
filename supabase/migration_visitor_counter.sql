-- =============================================================================
-- BELGAVI BATTLEGROUNDS — MIGRATION: PRIVACY-FIRST VISITOR COUNTER
-- Stores NO IP addresses or personal data (only SHA-256 hashes of random IDs).
-- Tracks: total_visits, unique_visitors, and today_visits (IST date).
-- Safe & idempotent.
-- =============================================================================

create table if not exists public.site_stats (
  id integer primary key default 1 check (id = 1),
  total_visits bigint not null default 0,
  unique_visitors bigint not null default 0,
  today_date date not null default ((now() at time zone 'Asia/Kolkata')::date),
  today_visits bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.site_stats (id, total_visits, unique_visitors)
values (1, 0, 0)
on conflict (id) do nothing;

create table if not exists public.visitor_seen (
  visitor_hash text primary key,
  first_seen_at timestamptz not null default now()
);

create table if not exists public.visitor_daily (
  visit_date date not null,
  visitor_hash text not null,
  primary key (visit_date, visitor_hash)
);

create index if not exists visitor_daily_date_idx on public.visitor_daily (visit_date);

-- RLS enabled on all 3 tables (no direct anon/captain writes)
alter table public.site_stats enable row level security;
alter table public.visitor_seen enable row level security;
alter table public.visitor_daily enable row level security;

drop policy if exists "site_stats_admin_read" on public.site_stats;
create policy "site_stats_admin_read"
  on public.site_stats for select
  using (public.is_admin());

drop policy if exists "visitor_seen_admin_read" on public.visitor_seen;
create policy "visitor_seen_admin_read"
  on public.visitor_seen for select
  using (public.is_admin());

drop policy if exists "visitor_daily_admin_read" on public.visitor_daily;
create policy "visitor_daily_admin_read"
  on public.visitor_daily for select
  using (public.is_admin());

-- Atomic RPC called strictly by backend service_role
create or replace function public.record_site_visit(p_visitor_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_new boolean := false;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_stats public.site_stats%rowtype;
begin
  -- Ensure singleton row exists
  insert into public.site_stats (id, total_visits, unique_visitors, today_date, today_visits)
  values (1, 0, 0, v_today, 0)
  on conflict (id) do nothing;

  if p_visitor_hash is not null and char_length(p_visitor_hash) >= 16 then
    insert into public.visitor_seen (visitor_hash)
    values (p_visitor_hash)
    on conflict (visitor_hash) do nothing;

    if found then
      v_is_new := true;
    end if;

    insert into public.visitor_daily (visit_date, visitor_hash)
    values (v_today, p_visitor_hash)
    on conflict (visit_date, visitor_hash) do nothing;
  end if;

  update public.site_stats
    set total_visits = total_visits + 1,
        unique_visitors = unique_visitors + case when v_is_new then 1 else 0 end,
        today_visits = case when today_date = v_today then today_visits + 1 else 1 end,
        today_date = v_today,
        updated_at = now()
    where id = 1
    returning * into v_stats;

  return jsonb_build_object(
    'total_visits', v_stats.total_visits,
    'unique_visitors', v_stats.unique_visitors,
    'today_visits', v_stats.today_visits
  );
end;
$$;

revoke all on function public.record_site_visit(text) from public;
revoke all on function public.record_site_visit(text) from anon, authenticated;
grant execute on function public.record_site_visit(text) to service_role;

-- Read-only helper RPC for GET /api/public/stats & /api/admin/overview
create or replace function public.get_site_visit_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_visits', coalesce((select total_visits from public.site_stats where id = 1), 0),
    'unique_visitors', coalesce((select unique_visitors from public.site_stats where id = 1), 0),
    'today_visits', coalesce((
      select case
        when today_date = (now() at time zone 'Asia/Kolkata')::date then today_visits
        else 0
      end
      from public.site_stats where id = 1
    ), 0)
  );
$$;

revoke all on function public.get_site_visit_stats() from public;
grant execute on function public.get_site_visit_stats() to service_role;
