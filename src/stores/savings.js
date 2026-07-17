import { defineStore, acceptHMRUpdate } from 'pinia'
import * as savingsService from '@/services/savingsService'

export const useSavingsStore = defineStore('savings', {
  state: () => ({
    goals: [],
    movementsByGoal: {},
    loading: false,
  }),

  getters: {
    totalSavingsUsd: (state) => state.goals.reduce((sum, g) => sum + Number(g.balance_usd), 0),
  },

  actions: {
    async loadGoals() {
      this.loading = true
      try {
        this.goals = await savingsService.getGoals()
      } finally {
        this.loading = false
      }
    },

    async createGoal({ name, targetAmountUsd }) {
      const goal = await savingsService.createGoal({ name, targetAmountUsd })
      this.goals.unshift({ ...goal, balance_usd: 0 })
    },

    async addMovement({ goalId, type, currency, amount, note }) {
      const movement = await savingsService.addMovement({ goalId, type, currency, amount, note })

      if (navigator.onLine) {
        await this.loadGoals()
        delete this.movementsByGoal[goalId]
      } else {
        // Offline: adjust local balance instead of reloading (no network to reload from).
        const goal = this.goals.find((g) => g.id === goalId)
        if (goal) {
          const delta =
            type === 'deposit' ? Number(movement.amount_usd) : -Number(movement.amount_usd)
          goal.balance_usd = Number(goal.balance_usd) + delta
        }
        if (this.movementsByGoal[goalId]) {
          this.movementsByGoal[goalId].unshift(movement)
        }
      }
    },

    async loadMovementsForGoal(goalId) {
      this.movementsByGoal[goalId] = await savingsService.getMovementsForGoal(goalId)
    },

    async deleteMovement({ goalId, movementId }) {
      await savingsService.deleteMovement(movementId)
      await this.loadGoals()
      await this.loadMovementsForGoal(goalId)
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSavingsStore, import.meta.hot))
}
