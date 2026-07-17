<template>
  <q-dialog v-model="show">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="positive" text-color="white" icon="mdi-cash-check" size="36px" />
        <div>
          <div class="text-h6 text-weight-bold">Registrar pago</div>
          <div class="text-caption text-grey">{{ debt?.description }}</div>
        </div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <CurrencyAmountInput
          v-model:amount="amount"
          v-model:currency="currency"
          label="Monto pagado"
        />
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-cash-check"
          label="Registrar"
          :loading="loading"
          @click="onConfirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import { useDebtsStore } from '@/stores/debts'
import CurrencyAmountInput from '@/components/CurrencyAmountInput.vue'

const props = defineProps({
  debt: { type: Object, default: null },
})

const show = defineModel({ default: false })
const debtsStore = useDebtsStore()
const $q = useQuasar()

const amount = ref(null)
const currency = ref('USD')
const loading = ref(false)

async function onConfirm() {
  if (!amount.value || amount.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingresa un monto válido' })
    return
  }
  loading.value = true
  try {
    await debtsStore.addPayment({
      debtId: props.debt.id,
      currency: currency.value,
      amount: amount.value,
    })
    show.value = false
    amount.value = null
    currency.value = 'USD'
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
