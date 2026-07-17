// Lightweight app-open gate on top of real Supabase Auth — not the primary
// credential, so a simple keyed SHA-256 (userId as pepper) is sufficient.
export async function hashPin(userId, pin) {
  const data = new TextEncoder().encode(`${userId}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
