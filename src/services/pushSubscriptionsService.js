import { supabase } from '@/lib/supabaseClient'

export async function saveSubscription(subscription) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const json = subscription.toJSON()
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: user.id,
      endpoint: json.endpoint,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    },
    { onConflict: 'endpoint' },
  )
  if (error) throw error
}

export async function removeSubscription(endpoint) {
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
  if (error) throw error
}

export async function hasAnySubscription() {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { count, error } = await supabase
    .from('push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
  if (error) throw error
  return count > 0
}
