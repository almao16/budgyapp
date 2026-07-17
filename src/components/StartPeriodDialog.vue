<template>
  <q-dialog v-model="show" persistent>
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="primary" text-color="white" icon="mdi-cash-plus" size="36px" />
        <div class="text-h6 text-weight-bold">Cobré hoy</div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <CurrencyAmountInput
          v-model:amount="income"
          v-model:currency="incomeCurrency"
          label="¿Cuánto cobraste?"
        />
        <q-input
          v-model.number="estimatedWeeks"
          outlined
          type="number"
          label="¿En cuántas semanas se te irá?"
          hint="Puedes ajustarlo, por defecto 4"
        />
        <div v-if="templatesStore.activeTemplates.length" class="text-caption text-grey">
          <q-spinner v-if="loadingPreview" size="14px" color="primary" />
          <span v-else>
            Tienes planeado ${{ fixedPreview.toFixed(2) }} en gastos fijos — no se resta de una vez,
            pero recuerda no gastarlo en ocio
          </span>
        </div>
        <div v-if="!isOnline" class="text-caption text-warning">
          Necesitas conexión para empezar un periodo.
        </div>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-cash-plus"
          label="Empezar periodo"
          :loading="loading"
          :disable="!isOnline"
          @click="onConfirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watchEffect } from 'vue'
import { useQuasar } from 'quasar'
import { usePeriodStore } from '@/stores/period'
import { useTemplatesStore } from '@/stores/templates'
import * as templatesService from '@/services/templatesService'
import CurrencyAmountInput from '@/components/CurrencyAmountInput.vue'
import { useOnline } from '@/composables/useOnline'

const show = defineModel({ default: false })
const periodStore = usePeriodStore()
const templatesStore = useTemplatesStore()
const $q = useQuasar()
const { isOnline } = useOnline()

const income = ref(null)
const incomeCurrency = ref('USD')
const estimatedWeeks = ref(4)
const loading = ref(false)
const fixedPreview = ref(0)
const loadingPreview = ref(false)

watchEffect(async () => {
  if (!templatesStore.activeTemplates.length) {
    fixedPreview.value = 0
    return
  }
  loadingPreview.value = true
  try {
    fixedPreview.value = await templatesService.previewFixedTotal(templatesStore.activeTemplates)
  } finally {
    loadingPreview.value = false
  }
})

async function onConfirm() {
  if (!income.value || income.value <= 0 || !estimatedWeeks.value || estimatedWeeks.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingresa un monto y número de semanas válidos' })
    return
  }
  loading.value = true
  try {
    await periodStore.startPeriod({
      currency: incomeCurrency.value,
      amount: income.value,
      estimatedWeeks: estimatedWeeks.value,
      fixedExpenseTemplates: templatesStore.activeTemplates,
    })
    show.value = false
    income.value = null
    incomeCurrency.value = 'USD'
    estimatedWeeks.value = 4
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
