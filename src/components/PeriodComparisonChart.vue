<template>
  <q-card class="q-mb-md shadow-2 rounded-borders">
    <q-card-section class="q-pa-md">
      <div class="text-subtitle1 text-weight-medium q-mb-sm">Comparativa entre periodos</div>
      <div v-if="!data.length" class="text-grey text-caption">Aún no hay suficientes periodos.</div>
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
  data: { type: Array, default: () => [] }, // [{ startedAt, income, spent, fixed }]
})

function formatLabel(iso) {
  return new Date(iso).toLocaleDateString('es-VE', { month: 'short', day: 'numeric' })
}

const option = computed(() => ({
  ...baseChartOptions,
  tooltip: {
    ...baseChartOptions.tooltip,
    valueFormatter: (v) => `$${Number(v).toFixed(2)}`,
  },
  legend: {
    data: ['Ingreso', 'Gastado', 'Fijos'],
    textStyle: { color: chrome.textSecondary },
    top: 0,
  },
  grid: { ...baseChartOptions.grid, top: 48 },
  xAxis: {
    type: 'category',
    data: props.data.map((d) => formatLabel(d.startedAt)),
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
      name: 'Ingreso',
      type: 'bar',
      data: props.data.map((d) => d.income),
      itemStyle: { color: categorical[0], borderRadius: [4, 4, 0, 0] },
      barMaxWidth: 24,
    },
    {
      name: 'Gastado',
      type: 'bar',
      data: props.data.map((d) => d.spent),
      itemStyle: { color: categorical[7], borderRadius: [4, 4, 0, 0] },
      barMaxWidth: 24,
    },
    {
      name: 'Fijos',
      type: 'bar',
      data: props.data.map((d) => d.fixed),
      itemStyle: { color: categorical[3], borderRadius: [4, 4, 0, 0] },
      barMaxWidth: 24,
    },
  ],
}))
</script>
