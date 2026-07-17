import { supabase } from '@/lib/supabaseClient'
import { getRates } from '@/services/exchangeRateService'
import { toUsdFields } from '@/lib/currency'
import { enqueue } from '@/lib/offlineQueue'

export async function getDebts() {
  const { data, error } = await supabase
    .from('debts_with_balance')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createDebt({ description, currency, amount }) {
  if (!navigator.onLine) {
    await enqueue('debtsService', 'createDebt', [{ description, currency, amount }])
    return {
      id: crypto.randomUUID(),
      description,
      status: 'active',
      currency,
      amount_total: amount,
      rate_bcv: null,
      rate_binance: null,
      amount_total_usd: amount,
      created_at: new Date().toISOString(),
      _pending: true,
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const rates = currency === 'VES' ? await getRates() : null
  const usdFields = toUsdFields({ currency, amount, rates })

  const { data, error } = await supabase
    .from('debts')
    .insert({
      user_id: user.id,
      description,
      currency: usdFields.currency,
      amount_total: usdFields.amount,
      rate_bcv: usdFields.rate_bcv,
      rate_binance: usdFields.rate_binance,
      amount_total_usd: usdFields.amount_usd,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateDebt(id, { description, currency, amount }) {
  const rates = currency === 'VES' ? await getRates() : null
  const usdFields = toUsdFields({ currency, amount, rates })

  const { data, error } = await supabase
    .from('debts')
    .update({
      description,
      currency: usdFields.currency,
      amount_total: usdFields.amount,
      rate_bcv: usdFields.rate_bcv,
      rate_binance: usdFields.rate_binance,
      amount_total_usd: usdFields.amount_usd,
    })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function addPayment({ debtId, currency, amount }) {
  if (!navigator.onLine) {
    await enqueue('debtsService', 'addPayment', [{ debtId, currency, amount }])
    return {
      id: crypto.randomUUID(),
      debt_id: debtId,
      currency,
      amount,
      rate_bcv: null,
      rate_binance: null,
      amount_usd: amount,
      paid_at: new Date().toISOString(),
      _pending: true,
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const rates = currency === 'VES' ? await getRates() : null
  const usdFields = toUsdFields({ currency, amount, rates })

  const { data, error } = await supabase
    .from('debt_payments')
    .insert({
      debt_id: debtId,
      user_id: user.id,
      ...usdFields,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deletePayment(id) {
  const { error } = await supabase.from('debt_payments').delete().eq('id', id)
  if (error) throw error
}

export async function getPaymentsForDebt(debtId) {
  const { data, error } = await supabase
    .from('debt_payments')
    .select('*')
    .eq('debt_id', debtId)
    .order('paid_at', { ascending: false })
  if (error) throw error
  return data
}
