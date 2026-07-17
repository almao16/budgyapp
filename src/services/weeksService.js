import { supabase } from '@/lib/supabaseClient'

export async function getOpenWeek(periodId) {
  const { data, error } = await supabase
    .from('weeks')
    .select('*')
    .eq('period_id', periodId)
    .eq('status', 'open')
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getWeeksForPeriod(periodId) {
  const { data, error } = await supabase
    .from('weeks')
    .select('*')
    .eq('period_id', periodId)
    .order('week_number', { ascending: true })
  if (error) throw error
  return data
}

export async function closeCurrentWeek() {
  const { data, error } = await supabase.rpc('close_current_week')
  if (error) throw error
  return data
}
