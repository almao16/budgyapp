<template>
  <q-card v-if="periodStore.fixedExpenses.length" class="q-mb-md shadow-2 rounded-borders">
    <q-card-section class="q-pa-md">
      <div class="text-subtitle1 text-weight-medium q-mb-sm row items-center q-gutter-xs">
        <q-icon name="mdi-receipt-text-outline" color="primary" size="18px" />
        Gastos fijos de este periodo
      </div>

      <div class="row q-col-gutter-xs q-mb-md">
        <div v-for="row in byCategory" :key="row.category" class="col-auto">
          <q-chip dense square :icon="categoryIcon(row.category)" class="bg-grey-2">
            {{ row.category }}: ${{ row.total.toFixed(2) }}
          </q-chip>
        </div>
      </div>

      <div v-for="f in periodStore.fixedExpensesWithActual" :key="f.id" class="q-mb-sm">
        <div class="row items-center justify-between text-caption">
          <span
            ><q-icon :name="categoryIcon(f.category)" size="14px" class="q-mr-xs" />{{
              f.name
            }}</span
          >
          <span :class="f.remaining < 0 ? 'text-negative' : 'text-grey-7'">
            ${{ f.actual.toFixed(2) }} / ${{ Number(f.amount_usd).toFixed(2) }}
          </span>
        </div>
        <q-linear-progress
          :value="Math.min(f.actual / Number(f.amount_usd), 1)"
          :color="f.remaining < 0 ? 'negative' : 'primary'"
          size="6px"
          rounded
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import { computed } from 'vue'
import { usePeriodStore } from '@/stores/period'
import { categoryIcon } from '@/lib/categoryIcons'

const periodStore = usePeriodStore()

const byCategory = computed(() => {
  const totals = {}
  for (const f of periodStore.fixedExpenses) {
    const key = f.category || 'Sin categoría'
    totals[key] = (totals[key] || 0) + Number(f.amount_usd)
  }
  return Object.entries(totals).map(([category, total]) => ({ category, total }))
})
</script>
