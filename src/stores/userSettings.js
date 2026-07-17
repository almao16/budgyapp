import { defineStore, acceptHMRUpdate } from 'pinia'
import * as userSettingsService from '@/services/userSettingsService'
import { hashPin } from '@/lib/pinHash'
import { useAuthStore } from '@/stores/auth'

export const useUserSettingsStore = defineStore('userSettings', {
  state: () => ({
    pinHash: null,
    backgroundUrl: null,
    loaded: false,
    // true once the gate has been passed for the current app session/resume
    unlocked: false,
  }),

  getters: {
    pinRequired: (state) => !!state.pinHash,
  },

  actions: {
    async loadSettings() {
      const settings = await userSettingsService.getSettings()
      this.pinHash = settings?.pin_hash ?? null
      this.backgroundUrl = settings?.background_url ?? null
      this.loaded = true
      if (!this.pinHash) this.unlocked = true
    },

    async uploadBackground(file) {
      this.backgroundUrl = await userSettingsService.uploadBackground(file, this.backgroundUrl)
    },

    async clearBackground() {
      await userSettingsService.clearBackground(this.backgroundUrl)
      this.backgroundUrl = null
    },

    async setPin(pin) {
      const authStore = useAuthStore()
      const hash = await hashPin(authStore.user.id, pin)
      await userSettingsService.setPin(hash)
      this.pinHash = hash
    },

    async clearPin() {
      await userSettingsService.clearPin()
      this.pinHash = null
      this.unlocked = true
    },

    async verifyPin(pin) {
      const authStore = useAuthStore()
      const hash = await hashPin(authStore.user.id, pin)
      const ok = hash === this.pinHash
      if (ok) this.unlocked = true
      return ok
    },

    lock() {
      if (this.pinHash) this.unlocked = false
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useUserSettingsStore, import.meta.hot))
}
