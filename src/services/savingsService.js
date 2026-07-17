import { supabase } from '@/lib/supabaseClient'
import { getRates } from '@/services/exchangeRateService'
import { toUsdFields } from '@/lib/currency'
import { enqueue } from '@/lib/offlineQueue'

export async function getGoals() {
  const { data, error } = await supabase
    .from('savings_goals_with_balance')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createGoal({ name, targetAmountUsd }) {
  if (!navigator.onLine) {
    await enqueue('savingsService', 'createGoal', [{ name, targetAmountUsd }])
    return {
      id: crypto.randomUUID(),
      name,
      target_amount_usd: targetAmountUsd || null,
      created_at: new Date().toISOString(),
      _pending: true,
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('savings_goals')
    .insert({
      user_id: user.id,
      name,
      target_amount_usd: targetAmountUsd || null,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function addMovement({ goalId, type, currency, amount, note }) {
  if (!navigator.onLine) {
    await enqueue('savingsService', 'addMovement', [{ goalId, type, currency, amount, note }])
    return {
      id: crypto.randomUUID(),
      goal_id: goalId,
      type,
      currency,
      amount,
      rate_bcv: null,
      rate_binance: null,
      amount_usd: amount,
      note: note || null,
      moved_at: new Date().toISOString(),
      _pending: true,
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const rates = currency === 'VES' ? await getRates() : null
  const usdFields = toUsdFields({ currency, amount, rates })

  const { data, error } = await supabase
    .from('savings_movements')
    .insert({
      goal_id: goalId,
      user_id: user.id,
      type,
      note: note || null,
      ...usdFields,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteMovement(id) {
  const { error } = await supabase.from('savings_movements').delete().eq('id', id)
  if (error) throw error
}

export async function getMovementsForGoal(goalId) {
  const { data, error } = await supabase
    .from('savings_movements')
    .select('*')
    .eq('goal_id', goalId)
    .order('moved_at', { ascending: false })
  if (error) throw error
  return data
}
