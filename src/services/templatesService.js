import { supabase } from '@/lib/supabaseClient'
import { getRates } from '@/services/exchangeRateService'
import { toUsdFields } from '@/lib/currency'
import { enqueue } from '@/lib/offlineQueue'

export async function getTemplates() {
  const { data, error } = await supabase
    .from('expense_templates')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function createTemplate({ name, category, currency, amount }) {
  if (!navigator.onLine) {
    await enqueue('templatesService', 'createTemplate', [{ name, category, currency, amount }])
    return {
      id: crypto.randomUUID(),
      name,
      category: category || null,
      active: true,
      currency,
      amount,
      created_at: new Date().toISOString(),
      _pending: true,
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('expense_templates')
    .insert({
      user_id: user.id,
      name,
      category: category || null,
      currency,
      amount,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateTemplate(id, { name, category, currency, amount }) {
  const { data, error } = await supabase
    .from('expense_templates')
    .update({ name, category: category || null, currency, amount })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function toggleActive(id, active) {
  const { data, error } = await supabase
    .from('expense_templates')
    .update({ active })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteTemplate(id) {
  const { error } = await supabase.from('expense_templates').delete().eq('id', id)
  if (error) throw error
}

export async function getFixedExpensesForPeriod(periodId) {
  const { data, error } = await supabase
    .from('period_fixed_expenses')
    .select('*')
    .eq('period_id', periodId)
  if (error) throw error
  return data
}

// Templates don't store a USD equivalent (no rate is "locked in" until the
// template is actually applied to a period) — so any USD figure shown for a
// template list is only an estimate at today's rate. Resolves rates once for
// the whole list and returns a Map<templateId, amountUsd> for display use.
export async function estimateUsdByTemplate(templates) {
  const needsRates = templates.some((t) => t.currency === 'VES')
  const rates = needsRates ? await getRates() : null
  return new Map(templates.map((t) => [t.id, toUsdFields({ ...t, rates }).amount_usd]))
}

// Used by StartPeriodDialog's "fixed total" preview.
export async function previewFixedTotal(templates) {
  const estimates = await estimateUsdByTemplate(templates)
  return [...estimates.values()].reduce((sum, v) => sum + v, 0)
}
