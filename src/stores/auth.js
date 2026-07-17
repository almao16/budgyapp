import { defineStore, acceptHMRUpdate } from 'pinia'
import * as authService from '@/services/authService'

let initPromise = null

export const useAuthStore = defineStore('auth', {
  state: () => ({
    session: null,
    ready: false,
  }),

  getters: {
    user: (state) => state.session?.user ?? null,
    isAuthenticated: (state) => !!state.session,
  },

  actions: {
    // Safe to call from multiple places (boot file + router guard) -
    // only runs the actual session fetch/subscription once.
    init() {
      if (!initPromise) {
        initPromise = (async () => {
          this.session = await authService.getSession()
          authService.onAuthStateChange((session) => {
            this.session = session
          })
          this.ready = true
        })()
      }
      return initPromise
    },

    async signUp(email, password) {
      this.session = await authService.signUp(email, password)
    },

    async signIn(email, password) {
      this.session = await authService.signIn(email, password)
    },

    async signOut() {
      await authService.signOut()
      this.session = null
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useAuthStore, import.meta.hot))
}
