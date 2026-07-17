<template>
  <q-page class="q-pa-md">
    <div class="text-h6 text-weight-bold q-mb-md row items-center q-gutter-sm">
      <q-icon name="mdi-history" color="primary" />
      Historial de periodos
    </div>

    <div v-if="loading" class="flex flex-center" style="height: 40vh">
      <q-spinner size="40px" color="primary" />
    </div>

    <q-list v-else-if="periods.length" bordered separator class="shadow-2 rounded-borders bg-white">
      <q-expansion-item
        v-for="period in periods"
        :key="period.id"
        group="periods"
        @show="loadWeeks(period)"
      >
        <template #header>
          <q-item-section avatar>
            <q-avatar
              :color="period.status === 'active' ? 'red-1' : 'grey-3'"
              :text-color="period.status === 'active' ? 'primary' : 'grey-7'"
              icon="mdi-calendar-range-outline"
            />
          </q-item-section>
          <q-item-section>
            <q-item-label>
              {{ formatDate(period.started_at) }} — ${{ Number(period.income_usd).toFixed(2) }}
            </q-item-label>
            <q-item-label caption>
              {{ period.status === 'active' ? 'Activo' : 'Cerrado' }} ·
              {{ period.estimated_weeks }} semanas estimadas
            </q-item-label>
          </q-item-section>
        </template>

        <q-list dense>
          <q-item v-for="week in weeksByPeriod[period.id] || []" :key="week.id">
            <q-item-section>
              Semana {{ week.week_number }}
              <span v-if="week.status === 'open'" class="text-primary">(abierta)</span>
            </q-item-section>
            <q-item-section v-if="week.status === 'closed'" side>
              Gastado ${{ Number(week.final_spent).toFixed(2) }} · Quedó ${{
                Number(week.final_remaining).toFixed(2)
              }}
            </q-item-section>
            <q-item-section v-else side>
              Presupuesto ${{ Number(week.budget).toFixed(2) }}
            </q-item-section>
          </q-item>
        </q-list>
      </q-expansion-item>
    </q-list>

    <div v-else class="text-grey text-center q-mt-xl">Aún no tienes periodos registrados.</div>
  </q-page>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import * as periodsService from '@/services/periodsService'
import * as weeksService from '@/services/weeksService'

const periods = ref([])
const weeksByPeriod = reactive({})
const loading = ref(true)

onMounted(async () => {
  periods.value = await periodsService.getPeriodHistory()
  loading.value = false
})

async function loadWeeks(period) {
  if (weeksByPeriod[period.id]) return
  weeksByPeriod[period.id] = await weeksService.getWeeksForPeriod(period.id)
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-VE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
</script>
