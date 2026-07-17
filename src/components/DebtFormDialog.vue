<template>
  <q-dialog v-model="show" @show="onShow">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="negative" text-color="white" icon="mdi-credit-card-outline" size="36px" />
        <div class="text-h6 text-weight-bold">{{ debt ? 'Editar deuda' : 'Nueva deuda' }}</div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <q-input
          v-model="description"
          outlined
          label="¿De qué o para qué es?"
          hint="Ej. Préstamo carro, Tarjeta tienda"
          autofocus
        />
        <CurrencyAmountInput
          v-model:amount="amount"
          v-model:currency="currency"
          label="Monto total"
        />
        <div v-if="debt" class="text-caption text-grey">
          Si cambias el monto total, el saldo pendiente se recalcula con los pagos que ya
          registraste.
        </div>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          :icon="debt ? 'mdi-content-save-outline' : 'mdi-plus'"
          :label="debt ? 'Guardar cambios' : 'Agregar'"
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

const description = ref('')
const amount = ref(null)
const currency = ref('USD')
const loading = ref(false)

function onShow() {
  if (props.debt) {
    description.value = props.debt.description
    amount.value = Number(props.debt.amount_total)
    currency.value = props.debt.currency
  } else {
    description.value = ''
    amount.value = null
    currency.value = 'USD'
  }
}

async function onConfirm() {
  if (!description.value || !amount.value || amount.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingresa un motivo y un monto válido' })
    return
  }
  loading.value = true
  try {
    if (props.debt) {
      await debtsStore.updateDebt(props.debt.id, {
        description: description.value,
        currency: currency.value,
        amount: amount.value,
      })
    } else {
      await debtsStore.createDebt({
        description: description.value,
        currency: currency.value,
        amount: amount.value,
      })
    }
    show.value = false
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
