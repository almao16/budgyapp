<template>
  <q-page class="q-pa-md">
    <div class="text-h6 text-weight-bold q-mb-md row items-center q-gutter-sm">
      <q-icon name="mdi-credit-card-outline" color="negative" />
      Deudas
    </div>

    <div v-if="debtsStore.loading" class="flex flex-center" style="height: 40vh">
      <q-spinner size="40px" color="primary" />
    </div>

    <template v-else>
      <q-card
        v-if="debtsStore.activeDebts.length"
        class="q-mb-md shadow-2 rounded-borders bg-negative text-white"
        style="max-width: 220px"
      >
        <q-card-section class="q-pa-md row items-center no-wrap q-gutter-sm">
          <q-icon name="mdi-alert-circle-outline" size="28px" />
          <div>
            <div class="text-caption">Total que debes</div>
            <div class="text-h5 text-weight-bold">${{ debtsStore.totalDebtUsd.toFixed(2) }}</div>
          </div>
        </q-card-section>
      </q-card>

      <q-list
        v-if="debtsStore.debts.length"
        bordered
        separator
        class="shadow-2 rounded-borders bg-white"
      >
        <q-expansion-item
          v-for="debt in debtsStore.debts"
          :key="debt.id"
          group="debts"
          @show="debtsStore.loadPaymentsForDebt(debt.id)"
        >
          <template #header>
            <q-item-section avatar>
              <q-avatar
                :color="debt.status === 'paid' ? 'green-1' : 'red-1'"
                :text-color="debt.status === 'paid' ? 'positive' : 'negative'"
                :icon="
                  debt.status === 'paid' ? 'mdi-check-circle-outline' : 'mdi-credit-card-outline'
                "
              />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ debt.description }}</q-item-label>
              <q-item-label caption>
                <span v-if="debt.status === 'paid'" class="text-positive">Pagada</span>
                <span v-else
                  >Debes ${{ Number(debt.balance_usd).toFixed(2) }} de ${{
                    Number(debt.amount_total_usd).toFixed(2)
                  }}</span
                >
              </q-item-label>
            </q-item-section>
            <q-item-section side>
              <div class="row items-center q-gutter-xs">
                <q-btn
                  v-if="debt.status === 'active'"
                  flat
                  dense
                  no-caps
                  color="primary"
                  icon="mdi-cash-check"
                  label="Pagar"
                  @click.stop="onPay(debt)"
                />
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  icon="mdi-pencil-outline"
                  color="grey"
                  @click.stop="onEditDebt(debt)"
                />
              </div>
            </q-item-section>
          </template>

          <q-list dense>
            <q-item v-for="payment in debtsStore.paymentsByDebt[debt.id] || []" :key="payment.id">
              <q-item-section>{{ formatDate(payment.paid_at) }}</q-item-section>
              <q-item-section side>
                <div class="row items-center q-gutter-xs">
                  <span>{{ formatAmount(payment) }}</span>
                  <q-btn
                    flat
                    dense
                    round
                    size="sm"
                    icon="mdi-trash-can-outline"
                    color="grey"
                    @click="onDeletePayment(debt.id, payment)"
                  />
                </div>
              </q-item-section>
            </q-item>
            <q-item v-if="(debtsStore.paymentsByDebt[debt.id] || []).length === 0">
              <q-item-section class="text-grey text-caption">Sin pagos registrados</q-item-section>
            </q-item>
          </q-list>
        </q-expansion-item>
      </q-list>

      <div v-else class="text-grey text-center q-mt-xl">Aún no tienes deudas registradas.</div>
    </template>

    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn fab color="primary" icon="mdi-plus" @click="onCreateDebt" />
    </q-page-sticky>

    <DebtFormDialog v-model="showFormDialog" :debt="editingDebt" />
    <DebtPaymentDialog v-model="showPaymentDialog" :debt="selectedDebt" />
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useDebtsStore } from '@/stores/debts'
import DebtFormDialog from '@/components/DebtFormDialog.vue'
import DebtPaymentDialog from '@/components/DebtPaymentDialog.vue'
import { formatAmount } from '@/lib/currency'

const $q = useQuasar()
const debtsStore = useDebtsStore()
const showFormDialog = ref(false)
const showPaymentDialog = ref(false)
const selectedDebt = ref(null)
const editingDebt = ref(null)

onMounted(() => {
  debtsStore.loadDebts()
})

function onPay(debt) {
  selectedDebt.value = debt
  showPaymentDialog.value = true
}

function onCreateDebt() {
  editingDebt.value = null
  showFormDialog.value = true
}

function onEditDebt(debt) {
  editingDebt.value = debt
  showFormDialog.value = true
}

function onDeletePayment(debtId, payment) {
  $q.dialog({
    title: 'Eliminar pago',
    message: `¿Eliminar este pago de ${formatAmount(payment)}?`,
    cancel: true,
    persistent: true,
  }).onOk(async () => {
    try {
      await debtsStore.deletePayment({ debtId, paymentId: payment.id })
    } catch (err) {
      $q.notify({ type: 'negative', message: err.message })
    }
  })
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-VE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
</script>
