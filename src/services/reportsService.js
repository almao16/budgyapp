import { supabase } from '@/lib/supabaseClient'

export async function getCategoryBreakdown(periodId) {
  const { data, error } = await supabase
    .from('expenses')
    .select('category, amount_usd, weeks!inner(period_id)')
    .eq('weeks.period_id', periodId)
  if (error) throw error

  const totals = {}
  for (const row of data) {
    const key = row.category || 'Sin categoría'
    totals[key] = (totals[key] || 0) + Number(row.amount_usd)
  }
  return Object.entries(totals)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export async function getPeriodComparison(limit = 6) {
  const { data, error } = await supabase
    .from('period_totals')
    .select('period_id, income_usd, spent_usd, fixed_total_usd, periods!inner(started_at)')
    .order('started_at', { foreignTable: 'periods', ascending: false })
    .limit(limit)
  if (error) throw error
  return data
    .map((row) => ({
      startedAt: row.periods.started_at,
      income: Number(row.income_usd),
      spent: Number(row.spent_usd),
      fixed: Number(row.fixed_total_usd),
    }))
    .reverse()
}

export async function getDebtSavingsEvolution() {
  const [{ data: payments, error: paymentsError }, { data: movements, error: movementsError }] =
    await Promise.all([
      supabase
        .from('debt_payments')
        .select('amount_usd, paid_at')
        .order('paid_at', { ascending: true }),
      supabase
        .from('savings_movements')
        .select('type, amount_usd, moved_at')
        .order('moved_at', { ascending: true }),
    ])
  if (paymentsError) throw paymentsError
  if (movementsError) throw movementsError

  let debtCumulative = 0
  const debtSeries = payments.map((p) => {
    debtCumulative += Number(p.amount_usd)
    return { date: p.paid_at, value: debtCumulative }
  })

  let savingsCumulative = 0
  const savingsSeries = movements.map((m) => {
    savingsCumulative += m.type === 'deposit' ? Number(m.amount_usd) : -Number(m.amount_usd)
    return { date: m.moved_at, value: savingsCumulative }
  })

  return { debtSeries, savingsSeries }
}
