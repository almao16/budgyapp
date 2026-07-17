import { defineStore, acceptHMRUpdate } from 'pinia'
import * as periodsService from '@/services/periodsService'
import * as weeksService from '@/services/weeksService'
import * as expensesService from '@/services/expensesService'
import * as templatesService from '@/services/templatesService'

export const usePeriodStore = defineStore('period', {
  state: () => ({
    activePeriod: null,
    weeks: [],
    expenses: [],
    fixedExpenses: [],
    fixedExpenseActuals: new Map(),
    incomeAdditions: [],
    periodHistory: [],
    loading: false,
  }),

  getters: {
    openWeek: (state) => state.weeks.find((w) => w.status === 'open') ?? null,
    closedWeeks: (state) => state.weeks.filter((w) => w.status === 'closed'),

    // Nothing is pre-reserved for fixed expenses — every real expense
    // (tagged to a fixed-expense line or not) counts against the weekly
    // discretionary budget the moment it's logged.
    weekSpent: (state) => state.expenses.reduce((sum, e) => sum + Number(e.amount_usd), 0),

    // Planned reference total (not subtracted from anything — see fixedActualTotal
    // for what's actually been spent so far against these lines).
    fixedTotal: (state) => state.fixedExpenses.reduce((sum, f) => sum + Number(f.amount_usd), 0),

    fixedActualTotal: (state) => {
      let sum = 0
      for (const v of state.fixedExpenseActuals.values()) sum += v
      return sum
    },

    fixedExpensesWithActual: (state) =>
      state.fixedExpenses.map((f) => {
        const actual = state.fixedExpenseActuals.get(f.id) || 0
        return { ...f, actual, remaining: Number(f.amount_usd) - actual }
      }),

    incomeAdditionsTotal: (state) =>
      state.incomeAdditions.reduce((sum, a) => sum + Number(a.amount_usd), 0),

    totalIncomeUsd() {
      return this.activePeriod
        ? Number(this.activePeriod.income_usd) + this.incomeAdditionsTotal
        : 0
    },

    weekRemaining() {
      return this.openWeek ? Number(this.openWeek.budget) - this.weekSpent : 0
    },

    periodSpent() {
      const closedSpent = this.closedWeeks.reduce((sum, w) => sum + Number(w.final_spent), 0)
      return closedSpent + this.weekSpent
    },

    periodRemaining() {
      return this.totalIncomeUsd - this.periodSpent
    },

    isPeriodExtended() {
      return (
        this.openWeek &&
        this.activePeriod &&
        this.openWeek.week_number > this.activePeriod.estimated_weeks
      )
    },
  },

  actions: {
    async loadActivePeriod() {
      this.loading = true
      try {
        this.activePeriod = await periodsService.getActivePeriod()
        if (this.activePeriod) {
          this.weeks = await weeksService.getWeeksForPeriod(this.activePeriod.id)
          const open = this.weeks.find((w) => w.status === 'open')
          this.expenses = open ? await expensesService.getExpensesForWeek(open.id) : []
          this.fixedExpenses = await templatesService.getFixedExpensesForPeriod(
            this.activePeriod.id,
          )
          this.fixedExpenseActuals = await expensesService.getFixedExpenseActuals(
            this.activePeriod.id,
          )
          this.incomeAdditions = await periodsService.getIncomeAdditions(this.activePeriod.id)
        } else {
          this.weeks = []
          this.expenses = []
          this.fixedExpenses = []
          this.fixedExpenseActuals = new Map()
          this.incomeAdditions = []
        }
      } finally {
        this.loading = false
      }
    },

    async startPeriod({ currency, amount, estimatedWeeks, fixedExpenseTemplates = [] }) {
      await periodsService.startPeriod({ currency, amount, estimatedWeeks, fixedExpenseTemplates })
      await this.loadActivePeriod()
    },

    async closeWeek() {
      await weeksService.closeCurrentWeek()
      await this.loadActivePeriod()
    },

    async addIncome({ description, currency, amount }) {
      await periodsService.addIncome({ description, currency, amount })
      await this.loadActivePeriod()
    },

    async addExpense({ currency, amount, description, category, fixedExpenseId }) {
      if (!this.openWeek) throw new Error('No open week to add an expense to')
      const expense = await expensesService.addExpense({
        weekId: this.openWeek.id,
        currency,
        amount,
        description,
        category,
        fixedExpenseId,
      })
      this.expenses.unshift(expense)
      if (fixedExpenseId) {
        this.fixedExpenseActuals.set(
          fixedExpenseId,
          (this.fixedExpenseActuals.get(fixedExpenseId) || 0) + Number(expense.amount_usd),
        )
      }
    },

    async loadPeriodHistory() {
      this.periodHistory = await periodsService.getPeriodHistory()
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(usePeriodStore, import.meta.hot))
}
