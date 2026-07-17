import { defineStore, acceptHMRUpdate } from 'pinia'
import * as templatesService from '@/services/templatesService'

export const useTemplatesStore = defineStore('templates', {
  state: () => ({
    templates: [],
    loading: false,
  }),

  getters: {
    activeTemplates: (state) => state.templates.filter((t) => t.active),
  },

  actions: {
    async loadTemplates() {
      this.loading = true
      try {
        this.templates = await templatesService.getTemplates()
      } finally {
        this.loading = false
      }
    },

    async createTemplate({ name, category, currency, amount }) {
      const template = await templatesService.createTemplate({ name, category, currency, amount })
      this.templates.push(template)
    },

    async updateTemplate(id, { name, category, currency, amount }) {
      const updated = await templatesService.updateTemplate(id, {
        name,
        category,
        currency,
        amount,
      })
      const idx = this.templates.findIndex((t) => t.id === id)
      if (idx !== -1) this.templates[idx] = updated
    },

    async toggleActive(id, active) {
      const updated = await templatesService.toggleActive(id, active)
      const idx = this.templates.findIndex((t) => t.id === id)
      if (idx !== -1) this.templates[idx] = updated
    },

    async deleteTemplate(id) {
      await templatesService.deleteTemplate(id)
      this.templates = this.templates.filter((t) => t.id !== id)
    },
  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useTemplatesStore, import.meta.hot))
}
