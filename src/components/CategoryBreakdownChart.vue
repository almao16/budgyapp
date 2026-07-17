<template>
  <q-card class="q-mb-md shadow-2 rounded-borders">
    <q-card-section class="q-pa-md">
      <div class="text-subtitle1 text-weight-medium q-mb-sm">
        Gasto por categoría (periodo actual)
      </div>
      <div v-if="!data.length" class="text-grey text-caption">Sin gastos registrados todavía.</div>
      <VChart v-else :option="option" autoresize style="height: 280px" />
    </q-card-section>
  </q-card>
</template>

<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import '@/lib/echartsSetup'
import { categorical, chrome, baseChartOptions } from '@/lib/chartTheme'

const props = defineProps({
  data: { type: Array, default: () => [] }, // [{ category, amount }]
})

const option = computed(() => {
  const sorted = [...props.data].sort((a, b) => a.amount - b.amount)
  return {
    ...baseChartOptions,
    tooltip: {
      ...baseChartOptions.tooltip,
      trigger: 'item',
      valueFormatter: (v) => `$${Number(v).toFixed(2)}`,
    },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: chrome.baseline } },
      splitLine: { lineStyle: { color: chrome.gridline } },
      axisLabel: { color: chrome.muted, formatter: (v) => `$${v}` },
    },
    yAxis: {
      type: 'category',
      data: sorted.map((d) => d.category),
      axisLine: { lineStyle: { color: chrome.baseline } },
      axisLabel: { color: chrome.textSecondary },
    },
    series: [
      {
        type: 'bar',
        data: sorted.map((d, i) => ({
          value: d.amount,
          itemStyle: { color: categorical[i % categorical.length], borderRadius: [0, 4, 4, 0] },
        })),
        barMaxWidth: 24,
        label: {
          show: true,
          position: 'right',
          color: chrome.textPrimary,
          formatter: (p) => `$${Number(p.value).toFixed(2)}`,
        },
      },
    ],
  }
})
</script>
