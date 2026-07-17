import { supabase } from '@/lib/supabaseClient'
import { getRates } from '@/services/exchangeRateService'
import { toUsdFields } from '@/lib/currency'

export async function getActivePeriod() {
  const { data, error } = await supabase
    .from('periods')
    .select('*')
    .eq('status', 'active')
    .maybeSingle()
  if (error) throw error
  return data
}

export async function startPeriod({
  currency,
  amount,
  estimatedWeeks,
  fixedExpenseTemplates = [],
}) {
  const needsRates = currency === 'VES' || fixedExpenseTemplates.some((t) => t.currency === 'VES')
  const rates = needsRates ? await getRates() : null

  const income = toUsdFields({ currency, amount, rates })

  const fixedExpenses = fixedExpenseTemplates.map((t) => ({
    template_id: t.id,
    name: t.name,
    category: t.category,
    ...toUsdFields({ currency: t.currency, amount: t.amount, rates }),
  }))

  const { data, error } = await supabase.rpc('start_period', {
    p_income_currency: income.currency,
    p_income_amount: income.amount,
    p_income_rate_bcv: income.rate_bcv,
    p_income_rate_binance: income.rate_binance,
    p_income_usd: income.amount_usd,
    p_estimated_weeks: estimatedWeeks,
    p_fixed_expenses: fixedExpenses,
  })
  if (error) throw error
  return data
}

export async function addIncome({ description, currency, amount }) {
  const rates = currency === 'VES' ? await getRates() : null
  const usdFields = toUsdFields({ currency, amount, rates })

  const { data, error } = await supabase.rpc('add_period_income', {
    p_description: description,
    p_currency: usdFields.currency,
    p_amount: usdFields.amount,
    p_rate_bcv: usdFields.rate_bcv,
    p_rate_binance: usdFields.rate_binance,
    p_amount_usd: usdFields.amount_usd,
  })
  if (error) throw error
  return data
}

export async function getIncomeAdditions(periodId) {
  const { data, error } = await supabase
    .from('period_income_additions')
    .select('*')
    .eq('period_id', periodId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getPeriodHistory() {
  const { data, error } = await supabase
    .from('periods')
    .select('*')
    .order('started_at', { ascending: false })
  if (error) throw error
  if (!data.length) return data

  // period_totals folds in extra income (see period_income_additions) —
  // merge it in so history shows the real total, not just the base amount.
  const { data: totals, error: totalsError } = await supabase
    .from('period_totals')
    .select('period_id, income_usd')
    .in(
      'period_id',
      data.map((p) => p.id),
    )
  if (totalsError) throw totalsError

  const totalsById = new Map(totals.map((t) => [t.period_id, t.income_usd]))
  return data.map((p) => ({ ...p, income_usd: totalsById.get(p.id) ?? p.income_usd }))
}
