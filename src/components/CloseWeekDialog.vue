<template>
  <q-dialog v-model="show">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="primary" text-color="white" icon="mdi-lock-check-outline" size="36px" />
        <div class="text-h6 text-weight-bold">
          Cerrar semana {{ periodStore.openWeek?.week_number }}
        </div>
      </q-card-section>
      <q-card-section class="text-body2">
        <p>
          Gastaste ${{ periodStore.weekSpent.toFixed(2) }} de ${{
            Number(periodStore.openWeek?.budget ?? 0).toFixed(2)
          }}.
        </p>
        <p>
          La próxima semana tendrás aproximadamente
          <strong>${{ previewNextBudget.toFixed(2) }}</strong> disponibles.
        </p>
        <p v-if="!isOnline" class="text-warning">Necesitas conexión para cerrar la semana.</p>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-lock-check-outline"
          label="Cerrar semana"
          :loading="loading"
          :disable="!isOnline"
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
import { useOnline } from '@/composables/useOnline'

const show = defineModel({ default: false })
const periodStore = usePeriodStore()
const $q = useQuasar()
const loading = ref(false)
const { isOnline } = useOnline()

const previewNextBudget = computed(() => {
  const remainingMoney = periodStore.periodRemaining
  const closedCountAfterThis = periodStore.closedWeeks.length + 1
  const remainingWeeks = Math.max(
    periodStore.activePeriod.estimated_weeks - closedCountAfterThis,
    1,
  )
  return remainingMoney / remainingWeeks
})

async function onConfirm() {
  loading.value = true
  try {
    await periodStore.closeWeek()
    show.value = false
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
