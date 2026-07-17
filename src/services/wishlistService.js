import { supabase } from '@/lib/supabaseClient'
import { getRates } from '@/services/exchangeRateService'
import { toUsdFields } from '@/lib/currency'

export async function getItems() {
  const { data, error } = await supabase
    .from('wishlist_items')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createItem({ name, currency, amount }) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const rates = currency === 'VES' ? await getRates() : null
  const usdFields = toUsdFields({ currency, amount, rates })

  const { data, error } = await supabase
    .from('wishlist_items')
    .insert({ user_id: user.id, name, ...usdFields })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateItem(id, { name, currency, amount }) {
  const rates = currency === 'VES' ? await getRates() : null
  const usdFields = toUsdFields({ currency, amount, rates })

  const { data, error } = await supabase
    .from('wishlist_items')
    .update({ name, ...usdFields })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteItem(id) {
  const { error } = await supabase.from('wishlist_items').delete().eq('id', id)
  if (error) throw error
}

// paymentMethod: 'cash' just marks it bought. 'cashea' also creates a real
// row in `debts` (it IS a debt) and links it via debt_id.
export async function markAsBought(item, paymentMethod) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let debtId = null
  if (paymentMethod === 'cashea') {
    const { data: debt, error: debtError } = await supabase
      .from('debts')
      .insert({
        user_id: user.id,
        description: `${item.name} (Cashea)`,
        currency: item.currency,
        amount_total: item.amount,
        rate_bcv: item.rate_bcv,
        rate_binance: item.rate_binance,
        amount_total_usd: item.amount_usd,
      })
      .select()
      .single()
    if (debtError) throw debtError
    debtId = debt.id
  }

  const { data, error } = await supabase
    .from('wishlist_items')
    .update({
      status: 'bought',
      payment_method: paymentMethod,
      debt_id: debtId,
      bought_at: new Date().toISOString(),
    })
    .eq('id', item.id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function markAsPending(id) {
  const { data, error } = await supabase
    .from('wishlist_items')
    .update({ status: 'pending', payment_method: null, debt_id: null, bought_at: null })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}
