import { defineBoot } from '#q-app'
import { getAll, remove } from '@/lib/offlineQueue'
import * as expensesService from '@/services/expensesService'
import * as templatesService from '@/services/templatesService'
import * as debtsService from '@/services/debtsService'
import * as savingsService from '@/services/savingsService'
import { usePeriodStore } from '@/stores/period'
import { useTemplatesStore } from '@/stores/templates'
import { useDebtsStore } from '@/stores/debts'
import { useSavingsStore } from '@/stores/savings'

const registry = {
  expensesService,
  templatesService,
  debtsService,
  savingsService,
}

let draining = false

async function drainQueue(store) {
  if (draining || !navigator.onLine) return
  draining = true
  try {
    const pending = await getAll()
    if (!pending.length) return

    for (const item of pending) {
      try {
        await registry[item.service][item.fn](...item.args)
        await remove(item.id)
      } catch (err) {
        // Leave it queued and keep going — one bad entry shouldn't block the rest.
        console.error('Failed to sync queued action', item, err)
      }
    }

    const periodStore = usePeriodStore(store)
    const templatesStore = useTemplatesStore(store)
    const debtsStore = useDebtsStore(store)
    const savingsStore = useSavingsStore(store)
    await Promise.all([
      periodStore.loadActivePeriod(),
      templatesStore.loadTemplates(),
      debtsStore.loadDebts(),
      savingsStore.loadGoals(),
    ])
  } finally {
    draining = false
  }
}

export default defineBoot(({ store }) => {
  window.addEventListener('online', () => drainQueue(store))
  if (navigator.onLine) drainQueue(store)
})
