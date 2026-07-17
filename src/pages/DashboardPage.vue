<template>
  <q-page class="q-pa-md">
    <div v-if="periodStore.loading" class="flex flex-center" style="height: 60vh">
      <q-spinner size="40px" color="primary" />
    </div>

    <template v-else>
      <FinanceOverviewCard />

      <div v-if="!periodStore.activePeriod" class="flex flex-center column" style="height: 60vh">
        <q-avatar size="96px" color="grey-3" text-color="grey-6" icon="mdi-cash-multiple" />
        <div class="text-subtitle1 text-grey q-mt-md q-mb-md">Aún no has registrado un cobro</div>
        <q-btn
          unelevated
          no-caps
          color="primary"
          label="Cobré hoy"
          icon="mdi-cash-plus"
          @click="showStartDialog = true"
        />
      </div>

      <div v-else>
        <PeriodSummaryCard />
        <FixedExpensesProgressCard />
        <CurrentWeekCard v-if="periodStore.openWeek" />

        <q-list
          v-if="periodStore.expenses.length"
          bordered
          separator
          class="q-mt-md shadow-2 rounded-borders bg-white"
        >
          <q-item-label header class="text-weight-medium">Gastos de esta semana</q-item-label>
          <q-item v-for="expense in periodStore.expenses" :key="expense.id">
            <q-item-section avatar>
              <q-avatar color="grey-2" text-color="grey-8" :icon="categoryIcon(expense.category)" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ expense.description }}</q-item-label>
              <q-item-label caption>
                {{ expense.category || 'Sin categoría' }}
                <span v-if="expense.fixed_expense_id" class="text-primary">
                  · {{ fixedExpenseName(expense.fixed_expense_id) }}
                </span>
              </q-item-label>
            </q-item-section>
            <q-item-section side>{{ formatAmount(expense) }}</q-item-section>
          </q-item>
        </q-list>

        <q-page-sticky position="bottom-right" :offset="[18, 18]">
          <q-btn fab color="primary" icon="mdi-plus" @click="showExpenseDialog = true" />
        </q-page-sticky>
      </div>
    </template>

    <StartPeriodDialog v-model="showStartDialog" />
    <ExpenseFormDialog v-model="showExpenseDialog" />
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { usePeriodStore } from '@/stores/period'
import { useTemplatesStore } from '@/stores/templates'
import { useDebtsStore } from '@/stores/debts'
import { useSavingsStore } from '@/stores/savings'
import PeriodSummaryCard from '@/components/PeriodSummaryCard.vue'
import FixedExpensesProgressCard from '@/components/FixedExpensesProgressCard.vue'
import FinanceOverviewCard from '@/components/FinanceOverviewCard.vue'
import CurrentWeekCard from '@/components/CurrentWeekCard.vue'
import StartPeriodDialog from '@/components/StartPeriodDialog.vue'
import ExpenseFormDialog from '@/components/ExpenseFormDialog.vue'
import { formatAmount } from '@/lib/currency'
import { categoryIcon } from '@/lib/categoryIcons'

const periodStore = usePeriodStore()
const templatesStore = useTemplatesStore()
const debtsStore = useDebtsStore()
const savingsStore = useSavingsStore()
const showStartDialog = ref(false)
const showExpenseDialog = ref(false)

onMounted(() => {
  periodStore.loadActivePeriod()
  templatesStore.loadTemplates()
  debtsStore.loadDebts()
  savingsStore.loadGoals()
})

function fixedExpenseName(fixedExpenseId) {
  return periodStore.fixedExpenses.find((f) => f.id === fixedExpenseId)?.name ?? ''
}
</script>
