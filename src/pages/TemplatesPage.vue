<template>
  <q-page class="q-pa-md">
    <div class="text-h6 text-weight-bold q-mb-md row items-center q-gutter-sm">
      <q-icon name="mdi-receipt-text-outline" color="primary" />
      Gastos fijos
    </div>
    <div class="text-caption text-grey q-mb-md">
      Se aplican automáticamente cada vez que inicias un periodo nuevo.
    </div>

    <div
      v-if="templatesStore.loading || loadingEstimates"
      class="flex flex-center"
      style="height: 40vh"
    >
      <q-spinner size="40px" color="primary" />
    </div>

    <template v-else>
      <div v-if="templatesStore.activeTemplates.length" class="row q-col-gutter-sm q-mb-md">
        <div class="col-12 col-sm-auto">
          <q-card class="shadow-2 rounded-borders bg-primary text-white" style="min-width: 160px">
            <q-card-section class="q-pa-md">
              <div class="text-caption text-grey-4">
                <q-icon name="mdi-receipt-text-outline" size="14px" /> Total gastos fijos activos
              </div>
              <div class="text-h5 text-weight-bold">${{ totalActiveUsd.toFixed(2) }}</div>
            </q-card-section>
          </q-card>
        </div>
        <div v-for="row in byCategory" :key="row.category" class="col-6 col-sm-auto">
          <q-card class="shadow-2 rounded-borders" style="min-width: 130px">
            <q-card-section class="q-pa-md">
              <div class="text-caption text-grey-7">{{ row.category }}</div>
              <div class="text-subtitle1 text-weight-bold">${{ row.total.toFixed(2) }}</div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <q-list
        v-if="templatesStore.templates.length"
        bordered
        separator
        class="shadow-2 rounded-borders bg-white"
      >
        <q-item
          v-for="template in templatesStore.templates"
          :key="template.id"
          clickable
          @click="onEdit(template)"
        >
          <q-item-section avatar>
            <q-avatar
              :color="template.active ? 'red-1' : 'grey-3'"
              :text-color="template.active ? 'primary' : 'grey-6'"
              :icon="categoryIcon(template.category)"
            />
          </q-item-section>
          <q-item-section>
            <q-item-label :class="{ 'text-grey-5': !template.active }">
              {{ template.name }}
            </q-item-label>
            <q-item-label caption>{{ template.category || 'Sin categoría' }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <div class="row items-center q-gutter-sm">
              <span :class="template.active ? '' : 'text-grey-5'">{{
                displayAmount(template)
              }}</span>
              <q-toggle
                :model-value="template.active"
                color="primary"
                @click.stop
                @update:model-value="(val) => templatesStore.toggleActive(template.id, val)"
              />
              <q-btn
                flat
                dense
                round
                icon="mdi-trash-can-outline"
                color="grey"
                @click.stop="onDelete(template)"
              />
            </div>
          </q-item-section>
        </q-item>
      </q-list>

      <div v-else class="text-grey text-center q-mt-xl">
        Aún no tienes gastos fijos registrados.
      </div>
    </template>

    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn fab color="primary" icon="mdi-plus" @click="onCreate" />
    </q-page-sticky>

    <TemplateFormDialog v-model="showFormDialog" :template="editingTemplate" />
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useTemplatesStore } from '@/stores/templates'
import TemplateFormDialog from '@/components/TemplateFormDialog.vue'
import * as templatesService from '@/services/templatesService'
import { categoryIcon } from '@/lib/categoryIcons'

const templatesStore = useTemplatesStore()
const $q = useQuasar()
const showFormDialog = ref(false)
const editingTemplate = ref(null)
const loadingEstimates = ref(false)
const usdEstimates = ref(new Map())

onMounted(() => {
  templatesStore.loadTemplates()
})

watch(
  () => templatesStore.templates,
  async (templates) => {
    if (!templates.length) {
      usdEstimates.value = new Map()
      return
    }
    loadingEstimates.value = true
    try {
      usdEstimates.value = await templatesService.estimateUsdByTemplate(templates)
    } finally {
      loadingEstimates.value = false
    }
  },
  { deep: true, immediate: true },
)

function estimatedUsd(template) {
  return usdEstimates.value.get(template.id) ?? 0
}

function displayAmount(template) {
  if (template.currency === 'VES') {
    const bs = Number(template.amount).toLocaleString('es-VE', { maximumFractionDigits: 2 })
    return `Bs ${bs} (≈ $${estimatedUsd(template).toFixed(2)} hoy)`
  }
  return `$${Number(template.amount).toFixed(2)}`
}

const totalActiveUsd = computed(() =>
  templatesStore.activeTemplates.reduce((sum, t) => sum + estimatedUsd(t), 0),
)

const byCategory = computed(() => {
  const totals = {}
  for (const t of templatesStore.activeTemplates) {
    const key = t.category || 'Sin categoría'
    totals[key] = (totals[key] || 0) + estimatedUsd(t)
  }
  return Object.entries(totals).map(([category, total]) => ({ category, total }))
})

function onCreate() {
  editingTemplate.value = null
  showFormDialog.value = true
}

function onEdit(template) {
  editingTemplate.value = template
  showFormDialog.value = true
}

function onDelete(template) {
  $q.dialog({
    title: 'Eliminar gasto fijo',
    message: `¿Eliminar "${template.name}"? Esto no afecta periodos ya iniciados.`,
    cancel: true,
    persistent: true,
  }).onOk(() => {
    templatesStore.deleteTemplate(template.id)
  })
}
</script>
