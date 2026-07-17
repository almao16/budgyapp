<template>
  <div>
    <q-input
      v-model.number="amount"
      outlined
      :label="label"
      :prefix="currency === 'USD' ? '$' : 'Bs'"
    />
    <div class="q-gutter-xs q-mt-sm">
      <q-chip
        clickable
        :color="currency === 'USD' ? 'primary' : undefined"
        :text-color="currency === 'USD' ? 'white' : undefined"
        @click="currency = 'USD'"
      >
        USD
      </q-chip>
      <q-chip
        clickable
        :disable="!isOnline"
        :color="currency === 'VES' ? 'primary' : undefined"
        :text-color="currency === 'VES' ? 'white' : undefined"
        @click="currency = 'VES'"
      >
        Bolívares
      </q-chip>
    </div>
    <div v-if="!isOnline" class="text-caption text-grey q-mt-xs">
      Necesitas conexión para registrar en bolívares
    </div>

    <div v-if="currency === 'VES'" class="text-caption q-mt-sm">
      <q-spinner v-if="loadingRates" size="16px" color="primary" />
      <span v-else-if="ratesError" class="text-negative">
        No se pudo obtener la tasa de cambio. Intenta de nuevo.
      </span>
      <template v-else-if="rates">
        <div>BCV: {{ rates.bcv.toFixed(2) }} · Binance: {{ rates.binance.toFixed(2) }} Bs/$</div>
        <div v-if="amount > 0" class="text-weight-medium">
          ≈ ${{ (amount / rates.binance).toFixed(2) }}
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { getRates } from '@/services/exchangeRateService'
import { useOnline } from '@/composables/useOnline'

defineProps({
  label: { type: String, default: 'Monto' },
})

const amount = defineModel('amount', { default: null })
const currency = defineModel('currency', { default: 'USD' })
const { isOnline } = useOnline()

const rates = ref(null)
const loadingRates = ref(false)
const ratesError = ref(false)

watch(
  currency,
  async (val) => {
    if (val !== 'VES' || rates.value) return
    loadingRates.value = true
    ratesError.value = false
    try {
      rates.value = await getRates()
    } catch {
      ratesError.value = true
    } finally {
      loadingRates.value = false
    }
  },
  { immediate: true },
)
</script>
