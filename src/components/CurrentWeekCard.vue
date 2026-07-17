<template>
  <q-card class="q-mb-md shadow-2 rounded-borders">
    <q-card-section class="q-pa-md">
      <div class="row items-center justify-between">
        <div class="text-subtitle1 text-weight-medium">
          <q-icon name="mdi-calendar-week" size="18px" class="q-mr-xs" />
          Semana {{ periodStore.openWeek.week_number }}
          <q-badge
            v-if="periodStore.isPeriodExtended"
            color="warning"
            text-color="black"
            class="q-ml-sm"
          >
            período extendido
          </q-badge>
        </div>
        <div class="text-caption text-grey">
          <q-icon name="mdi-clock-outline" size="14px" /> {{ daysLeftLabel }}
        </div>
      </div>

      <div class="text-h4 q-mt-sm" :class="remainingColorClass">
        ${{ periodStore.weekRemaining.toFixed(2) }}
      </div>
      <div class="text-caption text-grey">
        disponible de ${{ Number(periodStore.openWeek.budget).toFixed(2) }} esta semana
      </div>

      <q-linear-progress
        :value="progress"
        :color="progressColor"
        class="q-mt-sm"
        size="8px"
        rounded
      />
      <div class="text-caption q-mt-xs">Gastado: ${{ periodStore.weekSpent.toFixed(2) }}</div>
    </q-card-section>

    <q-card-actions align="right" class="q-px-md q-pb-md">
      <q-btn
        flat
        no-caps
        color="primary"
        icon="mdi-lock-check-outline"
        label="Cerrar semana"
        @click="showCloseDialog = true"
      />
    </q-card-actions>
  </q-card>

  <CloseWeekDialog v-model="showCloseDialog" />
</template>

<script setup>
import { ref, computed } from 'vue'
import { usePeriodStore } from '@/stores/period'
import CloseWeekDialog from '@/components/CloseWeekDialog.vue'

const periodStore = usePeriodStore()
const showCloseDialog = ref(false)

const progress = computed(() => {
  const budget = Number(periodStore.openWeek.budget)
  if (budget <= 0) return 1
  return Math.min(Math.max(periodStore.weekSpent / budget, 0), 1)
})

const progressColor = computed(() => {
  if (periodStore.weekRemaining < 0) return 'negative'
  if (progress.value > 0.8) return 'warning'
  return 'primary'
})

const remainingColorClass = computed(() =>
  periodStore.weekRemaining < 0 ? 'text-negative' : 'text-positive',
)

const daysLeftLabel = computed(() => {
  const openedAt = new Date(periodStore.openWeek.opened_at)
  const daysSince = Math.floor((Date.now() - openedAt.getTime()) / (1000 * 60 * 60 * 24))
  const daysLeft = Math.max(7 - daysSince, 0)
  return daysLeft === 0 ? 'último día (aprox.)' : `${daysLeft} días restantes (aprox.)`
})
</script>
