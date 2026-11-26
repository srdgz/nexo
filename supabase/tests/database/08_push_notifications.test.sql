begin;
select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a@example.com', '{"full_name": "User A"}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'b@example.com', '{"full_name": "User B"}');

insert into public.tasks (user_id, title, status, due_date, completed_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pagar el alquiler', 'pending', '2026-11-26', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Llamar al banco', 'in_progress', '2026-11-26', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Renovar el DNI', 'completed', '2026-11-26', now()),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Comprar regalos', 'pending', '2026-11-27', null);

insert into public.events (id, user_id, title, starts_at, ends_at, all_day) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Dentista',
   '2026-11-26 08:50:00+00', '2026-11-26 09:30:00+00', false),
  ('eeeeeeee-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Reunión',
   '2026-11-26 11:00:00+00', '2026-11-26 12:00:00+00', false),
  ('eeeeeeee-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Cumpleaños',
   '2026-11-25 23:00:00+00', '2026-11-26 23:00:00+00', true);

insert into public.budgets (id, user_id, category_id, amount, period_start)
select ('bbbbbbbb-0000-0000-0000-00000000000' || v.n)::uuid, c.user_id, c.id, v.amount, '2026-11-01'
from (values ('1', 'Alimentación', 200.00), ('2', 'Ocio', 100.00), ('3', 'Transporte', 100.00))
  as v(n, category, amount)
join public.categories c
  on c.user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and c.name = v.category;

insert into public.transactions (user_id, category_id, type, amount, transaction_date)
select c.user_id, c.id, c.type, v.amount, v.day::date
from (values
  ('Alimentación', 170.00, '2026-11-10'),
  ('Alimentación', 999.00, '2026-10-10'),
  ('Ocio', 120.00, '2026-11-12'),
  ('Transporte', 40.00, '2026-11-12')
) as v(category, amount, day)
join public.categories c
  on c.user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and c.name = v.category;

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select throws_ok(
  $$ insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
     values ('https://push.example.com/x', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'k', 'a') $$,
  '42501',
  null,
  'subscriptions are only saved through the function'
);
select lives_ok(
  $$ select public.register_push_subscription('https://push.example.com/a', 'key', 'secret', 'Europe/London') $$,
  'the owner registers this device'
);
select results_eq(
  $$ select endpoint from public.push_subscriptions $$,
  $$ values ('https://push.example.com/a') $$,
  'the owner sees the device'
);
select is(
  (select timezone from public.profiles),
  'Europe/London',
  'registering a device saves the time zone of the browser'
);
select lives_ok(
  $$ select public.register_push_subscription('https://push.example.com/a', 'key', 'secret', 'Mars/Base') $$,
  'an unknown time zone is ignored'
);
select throws_ok(
  $$ select * from public.push_deliveries $$,
  '42501',
  null,
  'users cannot read the delivery log'
);
select throws_ok(
  $$ select * from public.due_push_reminders() $$,
  '42501',
  null,
  'users cannot list reminders'
);

set local request.jwt.claim.sub = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select public.register_push_subscription('https://push.example.com/a', 'key2', 'secret2', null);
set local request.jwt.claim.sub = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select is(
  (select count(*)::integer from public.push_subscriptions),
  0,
  'a browser signed in with another account moves the device to it'
);

select public.register_push_subscription('https://push.example.com/a', 'key', 'secret', 'Europe/Madrid');

reset role;

select results_eq(
  $$ select kind, label, total, percent
     from public.due_push_reminders('2026-11-26 08:30:00+00')
     where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     order by kind, label $$,
  $$ values
       ('budget', 'Alimentación', 1, 85),
       ('budget', 'Ocio', 1, 120),
       ('event', 'Cumpleaños', 1, null::integer),
       ('event', 'Dentista', 1, null::integer),
       ('tasks', 'Llamar al banco', 2, null::integer) $$,
  'lists open tasks due today, events starting soon and budgets over 80 %'
);
select results_eq(
  $$ select key from public.due_push_reminders('2026-11-26 08:30:00+00')
     where kind = 'budget' order by key $$,
  $$ values ('budget:bbbbbbbb-0000-0000-0000-000000000001:80'),
            ('budget:bbbbbbbb-0000-0000-0000-000000000002:100') $$,
  'budget reminders say which threshold was reached'
);
select is(
  (select count(*)::integer from public.due_push_reminders('2026-11-26 06:30:00+00') where kind <> 'budget'),
  0,
  'task and all-day reminders wait until 8:00 local time'
);

insert into public.push_deliveries (user_id, key)
select user_id, key from public.due_push_reminders('2026-11-26 08:30:00+00');

select is(
  (select count(*)::integer from public.due_push_reminders('2026-11-26 08:30:00+00')),
  0,
  'a reminder is only sent once'
);

delete from public.push_deliveries;
update public.profiles
set notify_tasks = false, notify_events = false
where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select results_eq(
  $$ select distinct kind from public.due_push_reminders('2026-11-26 08:30:00+00') $$,
  $$ values ('budget') $$,
  'reminders the user turned off are skipped'
);

select * from finish();
rollback;
