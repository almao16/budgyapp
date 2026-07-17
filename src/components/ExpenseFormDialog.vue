<template>
  <q-dialog v-model="show">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="primary" text-color="white" icon="mdi-cart-plus" size="36px" />
        <div class="text-h6 text-weight-bold">Nuevo gasto</div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <CurrencyAmountInput v-model:amount="amount" v-model:currency="currency" label="Monto" />
        <q-input v-model="description" outlined label="Descripción" />
        <q-select
          v-model="fixedExpenseId"
          outlined
          emit-value
          map-options
          label="¿A qué corresponde?"
          :options="fixedExpenseOptions"
        />
        <div v-if="selectedFixedExpense" class="text-caption text-grey">
          Presupuestado ${{ Number(selectedFixedExpense.amount_usd).toFixed(2) }} · llevas gastado
          ${{ selectedFixedExpense.actual.toFixed(2) }} · quedan ${{
            selectedFixedExpense.remaining.toFixed(2)
          }}
        </div>
        <div class="q-gutter-xs">
          <q-chip
            v-for="cat in categories"
            :key="cat"
            clickable
            :icon="categoryIcon(cat)"
            :color="category === cat ? 'primary' : undefined"
            :text-color="category === cat ? 'white' : undefined"
            @click="category = category === cat ? null : cat"
          >
            {{ cat }}
          </q-chip>
        </div>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-plus"
          label="Agregar"
          :loading="loading"
          @click="onConfirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useQuasar } from 'quasar'
import { usePeriodStore } from '@/stores/period'
import CurrencyAmountInput from '@/components/CurrencyAmountInput.vue'
import { categoryIcon } from '@/lib/categoryIcons'

const show = defineModel({ default: false })
const periodStore = usePeriodStore()
const $q = useQuasar()

const categories = ['Comida', 'Transporte', 'Servicios', 'Entretenimiento', 'Salud', 'Otros']

const amount = ref(null)
const currency = ref('USD')
const description = ref('')
const category = ref(null)
const fixedExpenseId = ref(null)
const loading = ref(false)

const fixedExpenseOptions = computed(() => [
  { label: 'Gasto libre (no es de gastos fijos)', value: null },
  ...periodStore.fixedExpensesWithActual.map((f) => ({
    label: `${f.name} — quedan $${f.remaining.toFixed(2)}`,
    value: f.id,
  })),
])

const selectedFixedExpense = computed(() =>
  fixedExpenseId.value
    ? periodStore.fixedExpensesWithActual.find((f) => f.id === fixedExpenseId.value)
    : null,
)

async function onConfirm() {
  if (!amount.value || amount.value <= 0 || !description.value) {
    $q.notify({ type: 'negative', message: 'Ingresa un monto y una descripción' })
    return
  }
  loading.value = true
  try {
    await periodStore.addExpense({
      currency: currency.value,
      amount: amount.value,
      description: description.value,
      category: category.value,
      fixedExpenseId: fixedExpenseId.value,
    })
    show.value = false
    amount.value = null
    currency.value = 'USD'
    description.value = ''
    category.value = null
    fixedExpenseId.value = null
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
