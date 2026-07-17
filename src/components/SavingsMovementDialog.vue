<template>
  <q-dialog v-model="show">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="positive" text-color="white" icon="mdi-piggy-bank-outline" size="36px" />
        <div>
          <div class="text-h6 text-weight-bold">Movimiento</div>
          <div class="text-caption text-grey">{{ goal?.name }}</div>
        </div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <div class="q-gutter-xs">
          <q-chip
            clickable
            :color="type === 'deposit' ? 'positive' : undefined"
            :text-color="type === 'deposit' ? 'white' : undefined"
            icon="mdi-arrow-up-bold-circle-outline"
            @click="type = 'deposit'"
          >
            Depositar
          </q-chip>
          <q-chip
            clickable
            :color="type === 'withdrawal' ? 'warning' : undefined"
            :text-color="type === 'withdrawal' ? 'white' : undefined"
            icon="mdi-arrow-down-bold-circle-outline"
            @click="type = 'withdrawal'"
          >
            Retirar
          </q-chip>
        </div>
        <CurrencyAmountInput v-model:amount="amount" v-model:currency="currency" label="Monto" />
        <div v-if="type === 'withdrawal'" class="text-caption text-grey">
          Disponible: ${{ Number(goal?.balance_usd ?? 0).toFixed(2) }}
        </div>
        <q-input v-model="note" outlined label="Nota (opcional)" />
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          :color="type === 'deposit' ? 'positive' : 'warning'"
          :icon="
            type === 'deposit'
              ? 'mdi-arrow-up-bold-circle-outline'
              : 'mdi-arrow-down-bold-circle-outline'
          "
          label="Guardar"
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
import { useSavingsStore } from '@/stores/savings'
import CurrencyAmountInput from '@/components/CurrencyAmountInput.vue'

const props = defineProps({
  goal: { type: Object, default: null },
})

const show = defineModel({ default: false })
const savingsStore = useSavingsStore()
const $q = useQuasar()

const type = ref('deposit')
const amount = ref(null)
const currency = ref('USD')
const note = ref('')
const loading = ref(false)

async function onConfirm() {
  if (!amount.value || amount.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingresa un monto válido' })
    return
  }
  if (
    type.value === 'withdrawal' &&
    currency.value === 'USD' &&
    amount.value > props.goal.balance_usd
  ) {
    $q.notify({ type: 'negative', message: 'No puedes retirar más de lo disponible' })
    return
  }
  loading.value = true
  try {
    await savingsStore.addMovement({
      goalId: props.goal.id,
      type: type.value,
      currency: currency.value,
      amount: amount.value,
      note: note.value,
    })
    show.value = false
    amount.value = null
    currency.value = 'USD'
    note.value = ''
    type.value = 'deposit'
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
