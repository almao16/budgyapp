import { supabase } from '@/lib/supabaseClient'

export async function getSettings() {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function setPin(pinHash) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { error } = await supabase
    .from('user_settings')
    .upsert({ user_id: user.id, pin_hash: pinHash, updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function clearPin() {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { error } = await supabase
    .from('user_settings')
    .upsert({ user_id: user.id, pin_hash: null, updated_at: new Date().toISOString() })
  if (error) throw error
}

function pathFromPublicUrl(url) {
  const marker = '/backgrounds/'
  const idx = url.indexOf(marker)
  return idx === -1 ? null : url.slice(idx + marker.length)
}

export async function uploadBackground(file, previousUrl) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const ext = file.name.split('.').pop()
  const path = `${user.id}/${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage.from('backgrounds').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (uploadError) throw uploadError

  const {
    data: { publicUrl },
  } = supabase.storage.from('backgrounds').getPublicUrl(path)

  const { error } = await supabase
    .from('user_settings')
    .upsert({ user_id: user.id, background_url: publicUrl, updated_at: new Date().toISOString() })
  if (error) throw error

  // Best-effort cleanup of the previous image — don't fail the upload over it.
  const previousPath = previousUrl && pathFromPublicUrl(previousUrl)
  if (previousPath) {
    await supabase.storage
      .from('backgrounds')
      .remove([previousPath])
      .catch(() => {})
  }

  return publicUrl
}

export async function clearBackground(previousUrl) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { error } = await supabase
    .from('user_settings')
    .upsert({ user_id: user.id, background_url: null, updated_at: new Date().toISOString() })
  if (error) throw error

  const previousPath = previousUrl && pathFromPublicUrl(previousUrl)
  if (previousPath) {
    await supabase.storage
      .from('backgrounds')
      .remove([previousPath])
      .catch(() => {})
  }
}
