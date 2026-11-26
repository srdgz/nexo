import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.119.0';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

type Locale = 'es' | 'en';

interface Reminder {
  user_id: string;
  key: string;
  kind: 'tasks' | 'event' | 'budget';
  label: string;
  total: number;
  starts_at: string | null;
  all_day: boolean | null;
  percent: number | null;
  locale: string;
  timezone: string;
}

interface Subscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

interface Message {
  title: string;
  body: string;
  url: string;
  tag: string;
}

const TEXT = {
  es: {
    testTitle: 'NEXO',
    testBody: 'Las notificaciones funcionan en este dispositivo.',
    taskTitle: 'Tarea para hoy',
    tasksTitle: (count: number) => `Tienes ${count} tareas para hoy`,
    tasksBody: (label: string, rest: number) => `${label} y ${rest} más`,
    eventTitle: (label: string) => `Empieza pronto: ${label}`,
    eventBody: (time: string) => `A las ${time}`,
    allDayTitle: (label: string) => `Hoy: ${label}`,
    allDayBody: 'Todo el día',
    budgetTitle: (label: string, percent: number) => `${label}: ${percent} % del presupuesto`,
    budgetBody: 'Llevas gastado más del 80 % de lo previsto este mes.',
    overTitle: (label: string) => `Has superado el presupuesto de ${label}`,
    overBody: (percent: number) => `Llevas gastado el ${percent} % de lo previsto este mes.`,
  },
  en: {
    testTitle: 'NEXO',
    testBody: 'Notifications work on this device.',
    taskTitle: 'Task for today',
    tasksTitle: (count: number) => `You have ${count} tasks for today`,
    tasksBody: (label: string, rest: number) => `${label} and ${rest} more`,
    eventTitle: (label: string) => `Starting soon: ${label}`,
    eventBody: (time: string) => `At ${time}`,
    allDayTitle: (label: string) => `Today: ${label}`,
    allDayBody: 'All day',
    budgetTitle: (label: string, percent: number) => `${label}: ${percent}% of the budget`,
    budgetBody: 'You have spent over 80% of what you planned this month.',
    overTitle: (label: string) => `You went over the ${label} budget`,
    overBody: (percent: number) => `You have spent ${percent}% of what you planned this month.`,
  },
};

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function localeOf(value: string): Locale {
  return value === 'en' ? 'en' : 'es';
}

function timeIn(iso: string, locale: Locale, timeZone: string): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(iso));
}

function messageFor(reminder: Reminder): Message {
  const locale = localeOf(reminder.locale);
  const text = TEXT[locale];
  if (reminder.kind === 'tasks') {
    return {
      title: reminder.total > 1 ? text.tasksTitle(reminder.total) : text.taskTitle,
      body:
        reminder.total > 1 ? text.tasksBody(reminder.label, reminder.total - 1) : reminder.label,
      url: '/app/organization/tasks',
      tag: reminder.key,
    };
  }
  if (reminder.kind === 'event') {
    const allDay = reminder.all_day === true;
    return {
      title: allDay ? text.allDayTitle(reminder.label) : text.eventTitle(reminder.label),
      body: allDay
        ? text.allDayBody
        : text.eventBody(timeIn(reminder.starts_at ?? '', locale, reminder.timezone)),
      url: '/app/organization/calendar',
      tag: reminder.key,
    };
  }
  const percent = reminder.percent ?? 80;
  const over = percent >= 100;
  return {
    title: over ? text.overTitle(reminder.label) : text.budgetTitle(reminder.label, percent),
    body: over ? text.overBody(percent) : text.budgetBody,
    url: '/app/finances/budgets',
    tag: reminder.key,
  };
}

function payload(message: Message): string {
  return JSON.stringify({
    notification: {
      title: message.title,
      body: message.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: message.tag,
      data: {
        onActionClick: {
          default: { operation: 'navigateLastFocusedOrOpen', url: message.url },
        },
      },
    },
  });
}

async function deliver(
  admin: SupabaseClient,
  subscriptions: Subscription[],
  message: Message,
): Promise<number> {
  let sent = 0;
  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        payload(message),
        { TTL: 3600, urgency: 'normal' },
      );
      sent += 1;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await admin.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
      } else {
        console.error('push failed', status ?? 'unknown');
      }
    }
  }
  return sent;
}

async function subscriptionsOf(admin: SupabaseClient, userId: string): Promise<Subscription[]> {
  const { data } = await admin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .eq('user_id', userId);
  return (data ?? []) as Subscription[];
}

async function sendReminders(admin: SupabaseClient): Promise<Response> {
  const { data, error } = await admin.rpc('due_push_reminders');
  if (error) {
    return json({ error: 'query_failed' }, 500);
  }
  const reminders = (data ?? []) as Reminder[];
  const devices = new Map<string, Subscription[]>();
  let sent = 0;
  for (const reminder of reminders) {
    const { data: claimed, error: claimError } = await admin
      .from('push_deliveries')
      .upsert(
        { user_id: reminder.user_id, key: reminder.key },
        { onConflict: 'user_id,key', ignoreDuplicates: true },
      )
      .select('key');
    if (claimError || !claimed?.length) {
      continue;
    }
    if (!devices.has(reminder.user_id)) {
      devices.set(reminder.user_id, await subscriptionsOf(admin, reminder.user_id));
    }
    sent += await deliver(admin, devices.get(reminder.user_id) ?? [], messageFor(reminder));
  }
  return json({ reminders: reminders.length, sent }, 200);
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'GET' && request.method !== 'POST') {
    return json({ error: 'method_not_allowed' }, 405);
  }

  const url = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const cronSecret = Deno.env.get('PUSH_CRON_SECRET');
  const subject = Deno.env.get('VAPID_SUBJECT') ?? 'https://nexo-life-manager.vercel.app';
  if (!url || !serviceRoleKey || !publicKey || !privateKey) {
    return json({ error: 'not_configured' }, 503);
  }

  const authorization = request.headers.get('Authorization') ?? '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) {
    return json({ error: 'unauthorized' }, 401);
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (request.method === 'POST' && cronSecret && token === cronSecret) {
    return sendReminders(admin);
  }

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return json({ error: 'unauthorized' }, 401);
  }

  if (request.method === 'GET') {
    return json({ publicKey }, 200);
  }

  const body = (await request.json().catch(() => ({}))) as { action?: unknown };
  if (body.action !== 'test') {
    return json({ error: 'bad_request' }, 400);
  }
  const { data: profile } = await admin
    .from('profiles')
    .select('locale')
    .eq('id', data.user.id)
    .maybeSingle();
  const text = TEXT[localeOf(String(profile?.locale ?? 'es'))];
  const sent = await deliver(admin, await subscriptionsOf(admin, data.user.id), {
    title: text.testTitle,
    body: text.testBody,
    url: '/app/settings/preferences',
    tag: 'nexo-test',
  });
  return json({ sent }, 200);
});
