<template>
  <q-dialog v-model="show">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="positive" text-color="white" icon="mdi-cash-plus" size="36px" />
        <div class="text-h6 text-weight-bold">Ingreso extra</div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <q-input
          v-model="description"
          outlined
          label="¿De dónde salió?"
          hint="Ej. Trabajo extra, regalo, reembolso"
          autofocus
        />
        <CurrencyAmountInput v-model:amount="amount" v-model:currency="currency" label="Monto" />
        <div class="text-caption text-grey">
          Se suma a tu semana actual de una vez, sin cerrar el periodo.
        </div>
        <div v-if="!isOnline" class="text-caption text-warning">
          Necesitas conexión para agregar un ingreso.
        </div>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="positive"
          icon="mdi-cash-plus"
          label="Agregar"
          :loading="loading"
          :disable="!isOnline"
          @click="onConfirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import { usePeriodStore } from '@/stores/period'
import CurrencyAmountInput from '@/components/CurrencyAmountInput.vue'
import { useOnline } from '@/composables/useOnline'

const show = defineModel({ default: false })
const periodStore = usePeriodStore()
const $q = useQuasar()
const { isOnline } = useOnline()

const description = ref('')
const amount = ref(null)
const currency = ref('USD')
const loading = ref(false)

async function onConfirm() {
  if (!description.value || !amount.value || amount.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingresa de dónde salió y un monto válido' })
    return
  }
  loading.value = true
  try {
    await periodStore.addIncome({
      description: description.value,
      currency: currency.value,
      amount: amount.value,
    })
    show.value = false
    description.value = ''
    amount.value = null
    currency.value = 'USD'
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
