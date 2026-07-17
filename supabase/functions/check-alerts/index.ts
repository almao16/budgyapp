// Deno Edge Function, run on a schedule (see supabase/notifications-cron.sql).
// Checks active periods for "no budget left this week" / "few days left" and
// sends a Web Push notification to every device the user subscribed from.
//
// Required secrets (supabase secrets set ...):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. "mailto:you@example.com")
// SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided automatically by Supabase.

import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!
const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:budgy@example.com'

webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)

Deno.serve(async () => {
  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  const { data: periods, error } = await supabase
    .from('periods')
    .select('id, user_id, weeks!inner(id, budget, opened_at, status, alerted_at)')
    .eq('status', 'active')
    .eq('weeks.status', 'open')

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const results = []

  for (const period of periods ?? []) {
    const week = period.weeks[0]
    if (!week || week.alerted_at) continue

    const { data: expenses } = await supabase
      .from('expenses')
      .select('amount_usd')
      .eq('week_id', week.id)

    const spent = (expenses ?? []).reduce((sum, e) => sum + Number(e.amount_usd), 0)
    const remaining = Number(week.budget) - spent

    const daysSince = Math.floor(
      (Date.now() - new Date(week.opened_at).getTime()) / (1000 * 60 * 60 * 24),
    )
    const daysLeft = Math.max(7 - daysSince, 0)

    let alert = null
    if (remaining <= 0) {
      alert = { title: 'Budgy', body: 'Ya no tienes presupuesto disponible esta semana.' }
    } else if (daysLeft <= 1) {
      alert = {
        title: 'Budgy',
        body: `Te queda poco tiempo en esta semana ($${remaining.toFixed(2)} disponibles).`,
      }
    }

    if (!alert) continue

    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', period.user_id)

    let sentToAny = false
    for (const sub of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ ...alert, url: '/' }),
        )
        sentToAny = true
        results.push({ user_id: period.user_id, status: 'sent' })
      } catch (err) {
        // Subscription expired/revoked — stop trying to send to it.
        if (err.statusCode === 404 || err.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
        }
        results.push({ user_id: period.user_id, status: 'failed', error: String(err) })
      }
    }

    if (sentToAny) {
      await supabase.from('weeks').update({ alerted_at: new Date().toISOString() }).eq('id', week.id)
    }
  }

  return new Response(JSON.stringify({ checked: periods?.length ?? 0, results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
