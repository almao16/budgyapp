import { defineBoot } from '#q-app'
import { useAuthStore } from '@/stores/auth'

// Resolves the current Supabase session before the router's first
// navigation runs, so the auth guard never sees a false "logged out".
export default defineBoot(async ({ store }) => {
  const authStore = useAuthStore(store)
  await authStore.init()
})
