alter table public.profiles
  add column notify_tasks boolean not null default true,
  add column notify_events boolean not null default true,
  add column notify_budgets boolean not null default true;

create table public.push_subscriptions (
  endpoint    text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  p256dh      text not null check (char_length(p256dh) between 1 and 200),
  auth        text not null check (char_length(auth) between 1 and 100),
  created_at  timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create table public.push_deliveries (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  key      text not null check (char_length(key) <= 200),
  sent_at  timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.push_subscriptions enable row level security;
alter table public.push_deliveries enable row level security;

create policy "push_subscriptions_select_own" on public.push_subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "push_subscriptions_delete_own" on public.push_subscriptions for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.push_subscriptions, public.push_deliveries from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant select, insert, update, delete on public.push_subscriptions, public.push_deliveries to service_role;

create or replace function public.register_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_timezone text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, uid, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        created_at = now();
  if p_timezone is not null and exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    update public.profiles set timezone = p_timezone where id = uid;
  end if;
end
$$;

create or replace function public.due_push_reminders(p_now timestamptz default now())
returns table (
  user_id uuid,
  key text,
  kind text,
  label text,
  total integer,
  starts_at timestamptz,
  all_day boolean,
  percent integer,
  locale text,
  timezone text
)
language sql
stable
security definer
set search_path = ''
as $$
  with people as (
    select
      p.id,
      p.locale,
      p.timezone,
      p.notify_tasks,
      p.notify_events,
      p.notify_budgets,
      (p_now at time zone p.timezone) as local_now
    from public.profiles p
    where exists (select 1 from public.push_subscriptions s where s.user_id = p.id)
  ),
  reminders as (
    select
      pe.id as user_id,
      'tasks:' || (pe.local_now::date)::text as key,
      'tasks' as kind,
      min(t.title) as label,
      count(*)::integer as total,
      null::timestamptz as starts_at,
      null::boolean as all_day,
      null::integer as percent,
      pe.locale,
      pe.timezone
    from people pe
    join public.tasks t on t.user_id = pe.id
    where pe.notify_tasks
      and t.status <> 'completed'
      and t.due_date = pe.local_now::date
      and pe.local_now::time >= time '08:00'
    group by pe.id, pe.local_now, pe.locale, pe.timezone

    union all

    select
      pe.id,
      'event:' || e.id::text || ':' || extract(epoch from e.starts_at)::bigint::text,
      'event',
      e.title,
      1,
      e.starts_at,
      e.all_day,
      null,
      pe.locale,
      pe.timezone
    from people pe
    join public.events e on e.user_id = pe.id
    where pe.notify_events
      and (
        (not e.all_day and e.starts_at > p_now and e.starts_at <= p_now + interval '30 minutes')
        or (
          e.all_day
          and (e.starts_at at time zone pe.timezone)::date = pe.local_now::date
          and pe.local_now::time >= time '08:00'
        )
      )

    union all

    select
      pe.id,
      'budget:' || b.id::text || ':' || case when spent.amount >= b.amount then '100' else '80' end,
      'budget',
      c.name,
      1,
      null,
      null,
      floor(spent.amount * 100 / b.amount)::integer,
      pe.locale,
      pe.timezone
    from people pe
    join public.budgets b
      on b.user_id = pe.id
     and b.period_start = date_trunc('month', pe.local_now)::date
    join public.categories c on c.id = b.category_id
    cross join lateral (
      select coalesce(sum(t.amount), 0) as amount
      from public.transactions t
      where t.user_id = pe.id
        and t.type = 'expense'
        and t.category_id = b.category_id
        and t.transaction_date >= b.period_start
        and t.transaction_date < (b.period_start + interval '1 month')::date
    ) spent
    where pe.notify_budgets
      and spent.amount >= b.amount * 0.8
  )
  select r.*
  from reminders r
  where not exists (
    select 1 from public.push_deliveries d where d.user_id = r.user_id and d.key = r.key
  )
  order by r.user_id, r.kind, r.key;
$$;

revoke all on function public.register_push_subscription(text, text, text, text) from public, anon;
revoke all on function public.due_push_reminders(timestamptz) from public, anon, authenticated;
grant execute on function public.register_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.due_push_reminders(timestamptz) to service_role;
