import { defineStore, acceptHMRUpdate } from 'pinia'
import * as wishlistService from '@/services/wishlistService'
import { useDebtsStore } from '@/stores/debts'

export const useWishlistStore = defineStore('wishlist', {
  state: () => ({
    items: [],
    loading: false,
  }),

  getters: {
    pendingItems: (state) => state.items.filter((i) => i.status === 'pending'),
    boughtItems: (state) => state.items.filter((i) => i.status === 'bought'),
    pendingTotalUsd: (state) =>
      state.items
        .filter((i) => i.status === 'pending')
        .reduce((sum, i) => sum + Number(i.amount_usd), 0),
  },

  actions: {
    async loadItems() {
      this.loading = true
      try {
        this.items = await wishlistService.getItems()
      } finally {
        this.loading = false
      }
    },

    async createItem({ name, currency, amount }) {
      const item = await wishlistService.createItem({ name, currency, amount })
      this.items.unshift(item)
    },

    async updateItem(id, { name, currency, amount }) {
      const updated = await wishlistService.updateItem(id, { name, currency, amount })
      const idx = this.items.findIndex((i) => i.id === id)
      if (idx !== -1) this.items[idx] = updated
    },

    async deleteItem(id) {
      await wishlistService.deleteItem(id)
      this.items = this.items.filter((i) => i.id !== id)
    },

    async markAsBought(item, paymentMethod) {
      const updated = await wishlistService.markAsBought(item, paymentMethod)
      const idx = this.items.findIndex((i) => i.id === item.id)
      if (idx !== -1) this.items[idx] = updated
      if (paymentMethod === 'cashea') {
        const debtsStore = useDebtsStore()
        await debtsStore.loadDebts()
      }
    },

    async markAsPending(id) {
      const updated = await wishlistService.markAsPending(id)
      const idx = this.items.findIndex((i) => i.id === id)
      if (idx !== -1) this.items[idx] = updated
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useWishlistStore, import.meta.hot))
}
