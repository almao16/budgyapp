import { defineBoot } from '#q-app'
import { watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useUserSettingsStore } from '@/stores/userSettings'

const HIDDEN_LOCK_THRESHOLD_MS = 30 * 1000

export default defineBoot(({ store }) => {
  const authStore = useAuthStore(store)
  const userSettingsStore = useUserSettingsStore(store)

  watch(
    () => authStore.isAuthenticated,
    (isAuthenticated) => {
      if (isAuthenticated) {
        userSettingsStore.loadSettings()
      } else {
        userSettingsStore.$reset()
      }
    },
    { immediate: true },
  )

  let hiddenAt = null
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      return
    }
    if (hiddenAt && Date.now() - hiddenAt > HIDDEN_LOCK_THRESHOLD_MS) {
      userSettingsStore.lock()
    }
    hiddenAt = null
  })
})
