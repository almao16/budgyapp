import { supabase } from '@/lib/supabaseClient'
import { getRates } from '@/services/exchangeRateService'
import { toUsdFields } from '@/lib/currency'
import { enqueue } from '@/lib/offlineQueue'

export async function getExpensesForWeek(weekId) {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('week_id', weekId)
    .order('spent_at', { ascending: false })
  if (error) throw error
  return data
}

export async function addExpense({
  weekId,
  currency,
  amount,
  description,
  category,
  fixedExpenseId,
}) {
  if (!navigator.onLine) {
    // VES is disabled in the UI while offline (conversion needs the rate API),
    // so this only ever queues plain USD amounts.
    await enqueue('expensesService', 'addExpense', [
      { weekId, currency, amount, description, category, fixedExpenseId },
    ])
    return {
      id: crypto.randomUUID(),
      week_id: weekId,
      description,
      category: category || null,
      fixed_expense_id: fixedExpenseId || null,
      currency,
      amount,
      rate_bcv: null,
      rate_binance: null,
      amount_usd: amount,
      spent_at: new Date().toISOString(),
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
    .from('expenses')
    .insert({
      week_id: weekId,
      user_id: user.id,
      description,
      category: category || null,
      fixed_expense_id: fixedExpenseId || null,
      ...usdFields,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

// Actual spend so far this period against each planned fixed-expense line —
// summed across all weeks in the period, not just the currently open one,
// since a fixed-expense budget is a per-period thing, not a per-week thing.
export async function getFixedExpenseActuals(periodId) {
  const { data, error } = await supabase
    .from('expenses')
    .select('fixed_expense_id, amount_usd, weeks!inner(period_id)')
    .eq('weeks.period_id', periodId)
    .not('fixed_expense_id', 'is', null)
  if (error) throw error

  const totals = new Map()
  for (const row of data) {
    totals.set(
      row.fixed_expense_id,
      (totals.get(row.fixed_expense_id) || 0) + Number(row.amount_usd),
    )
  }
  return totals
}
