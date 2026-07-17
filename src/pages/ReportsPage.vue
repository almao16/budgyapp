<template>
  <q-page class="q-pa-md">
    <div class="text-h6 text-weight-bold q-mb-md row items-center q-gutter-sm">
      <q-icon name="mdi-chart-bar" color="primary" />
      Reportes
    </div>

    <div v-if="loading" class="flex flex-center" style="height: 40vh">
      <q-spinner size="40px" color="primary" />
    </div>

    <template v-else>
      <CategoryBreakdownChart :data="categoryBreakdown" />
      <PeriodComparisonChart :data="periodComparison" />
      <SavingsDebtEvolutionChart :debt-series="debtSeries" :savings-series="savingsSeries" />
    </template>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { usePeriodStore } from '@/stores/period'
import * as reportsService from '@/services/reportsService'
import CategoryBreakdownChart from '@/components/CategoryBreakdownChart.vue'
import PeriodComparisonChart from '@/components/PeriodComparisonChart.vue'
import SavingsDebtEvolutionChart from '@/components/SavingsDebtEvolutionChart.vue'

const periodStore = usePeriodStore()

const loading = ref(true)
const categoryBreakdown = ref([])
const periodComparison = ref([])
const debtSeries = ref([])
const savingsSeries = ref([])

onMounted(async () => {
  try {
    if (!periodStore.activePeriod) {
      await periodStore.loadActivePeriod()
    }

    const [breakdown, comparison, evolution] = await Promise.all([
      periodStore.activePeriod
        ? reportsService.getCategoryBreakdown(periodStore.activePeriod.id)
        : Promise.resolve([]),
      reportsService.getPeriodComparison(),
      reportsService.getDebtSavingsEvolution(),
    ])

    categoryBreakdown.value = breakdown
    periodComparison.value = comparison
    debtSeries.value = evolution.debtSeries
    savingsSeries.value = evolution.savingsSeries
  } finally {
    loading.value = false
  }
})
</script>
