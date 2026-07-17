import { defineStore, acceptHMRUpdate } from 'pinia'
import * as debtsService from '@/services/debtsService'

export const useDebtsStore = defineStore('debts', {
  state: () => ({
    debts: [],
    paymentsByDebt: {},
    loading: false,
  }),

  getters: {
    activeDebts: (state) => state.debts.filter((d) => d.status === 'active'),
    paidDebts: (state) => state.debts.filter((d) => d.status === 'paid'),
    totalDebtUsd: (state) =>
      state.debts
        .filter((d) => d.status === 'active')
        .reduce((sum, d) => sum + Number(d.balance_usd), 0),
  },

  actions: {
    async loadDebts() {
      this.loading = true
      try {
        this.debts = await debtsService.getDebts()
      } finally {
        this.loading = false
      }
    },

    async createDebt({ description, currency, amount }) {
      const debt = await debtsService.createDebt({ description, currency, amount })
      this.debts.unshift({ ...debt, balance_usd: debt.amount_total_usd })
    },

    async updateDebt(id, { description, currency, amount }) {
      await debtsService.updateDebt(id, { description, currency, amount })
      await this.loadDebts()
    },

    async addPayment({ debtId, currency, amount }) {
      const payment = await debtsService.addPayment({ debtId, currency, amount })

      if (navigator.onLine) {
        await this.loadDebts()
        delete this.paymentsByDebt[debtId]
      } else {
        // Offline: adjust local balance instead of reloading (no network to reload from).
        const debt = this.debts.find((d) => d.id === debtId)
        if (debt) {
          debt.balance_usd = Number(debt.balance_usd) - Number(payment.amount_usd)
          if (debt.balance_usd <= 0) debt.status = 'paid'
        }
        if (this.paymentsByDebt[debtId]) {
          this.paymentsByDebt[debtId].unshift(payment)
        }
      }
    },

    async loadPaymentsForDebt(debtId) {
      this.paymentsByDebt[debtId] = await debtsService.getPaymentsForDebt(debtId)
    },

    async deletePayment({ debtId, paymentId }) {
      await debtsService.deletePayment(paymentId)
      await this.loadDebts()
      await this.loadPaymentsForDebt(debtId)
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useDebtsStore, import.meta.hot))
}
