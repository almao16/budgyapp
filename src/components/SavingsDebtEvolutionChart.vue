<template>
  <q-card class="q-mb-md shadow-2 rounded-borders">
    <q-card-section class="q-pa-md">
      <div class="text-subtitle1 text-weight-medium q-mb-sm">
        Evolución de ahorros y pagos de deuda
      </div>
      <div v-if="!debtSeries.length && !savingsSeries.length" class="text-grey text-caption">
        Aún no hay movimientos registrados.
      </div>
      <VChart v-else :option="option" autoresize style="height: 300px" />
    </q-card-section>
  </q-card>
</template>

<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import '@/lib/echartsSetup'
import { categorical, chrome, baseChartOptions } from '@/lib/chartTheme'

const props = defineProps({
  debtSeries: { type: Array, default: () => [] }, // [{ date, value }]
  savingsSeries: { type: Array, default: () => [] },
})

const option = computed(() => ({
  ...baseChartOptions,
  tooltip: {
    ...baseChartOptions.tooltip,
    trigger: 'axis',
    valueFormatter: (v) => `$${Number(v).toFixed(2)}`,
  },
  legend: {
    data: ['Ahorros', 'Pagado en deudas'],
    textStyle: { color: chrome.textSecondary },
    top: 0,
  },
  grid: { ...baseChartOptions.grid, top: 48 },
  xAxis: {
    type: 'time',
    axisLine: { lineStyle: { color: chrome.baseline } },
    axisLabel: { color: chrome.muted },
  },
  yAxis: {
    type: 'value',
    axisLine: { lineStyle: { color: chrome.baseline } },
    splitLine: { lineStyle: { color: chrome.gridline } },
    axisLabel: { color: chrome.muted, formatter: (v) => `$${v}` },
  },
  series: [
    {
      name: 'Ahorros',
      type: 'line',
      data: props.savingsSeries.map((d) => [d.date, d.value]),
      lineStyle: { width: 2, color: categorical[0] },
      itemStyle: { color: categorical[0] },
      symbolSize: 8,
      areaStyle: { color: categorical[0], opacity: 0.1 },
    },
    {
      name: 'Pagado en deudas',
      type: 'line',
      data: props.debtSeries.map((d) => [d.date, d.value]),
      lineStyle: { width: 2, color: categorical[5] },
      itemStyle: { color: categorical[5] },
      symbolSize: 8,
      areaStyle: { color: categorical[5], opacity: 0.1 },
    },
  ],
}))
</script>
