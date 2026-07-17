<template>
  <q-page class="q-pa-md">
    <div class="text-h6 text-weight-bold q-mb-md row items-center q-gutter-sm">
      <q-icon name="mdi-piggy-bank-outline" color="positive" />
      Ahorros
    </div>

    <div v-if="savingsStore.loading" class="flex flex-center" style="height: 40vh">
      <q-spinner size="40px" color="primary" />
    </div>

    <div v-else-if="savingsStore.goals.length">
      <q-card
        v-for="goal in savingsStore.goals"
        :key="goal.id"
        class="q-mb-md shadow-2 rounded-borders"
      >
        <q-card-section class="q-pa-md">
          <div class="row items-center justify-between">
            <div class="text-subtitle1 text-weight-medium row items-center q-gutter-xs">
              <q-icon name="mdi-piggy-bank-outline" color="positive" size="20px" />
              {{ goal.name }}
            </div>
            <q-btn
              flat
              dense
              no-caps
              color="primary"
              icon="mdi-swap-vertical"
              label="Movimiento"
              @click="onMove(goal)"
            />
          </div>
          <div class="text-h5 q-mt-sm">${{ Number(goal.balance_usd).toFixed(2) }}</div>
          <template v-if="goal.target_amount_usd">
            <div class="text-caption text-grey">
              de ${{ Number(goal.target_amount_usd).toFixed(2) }}
            </div>
            <q-linear-progress
              :value="Math.min(goal.balance_usd / goal.target_amount_usd, 1)"
              color="positive"
              class="q-mt-sm"
              size="8px"
              rounded
            />
          </template>

          <q-expansion-item
            label="Ver movimientos"
            dense
            class="q-mt-sm"
            @show="savingsStore.loadMovementsForGoal(goal.id)"
          >
            <q-list dense>
              <q-item v-for="m in savingsStore.movementsByGoal[goal.id] || []" :key="m.id">
                <q-item-section>
                  <q-item-label :class="m.type === 'deposit' ? 'text-positive' : 'text-warning'">
                    <q-icon
                      :name="
                        m.type === 'deposit'
                          ? 'mdi-arrow-up-bold-circle-outline'
                          : 'mdi-arrow-down-bold-circle-outline'
                      "
                    />
                    {{ m.note || (m.type === 'deposit' ? 'Depósito' : 'Retiro') }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <div class="row items-center q-gutter-xs">
                    <span>{{ formatAmount(m) }}</span>
                    <q-btn
                      flat
                      dense
                      round
                      size="sm"
                      icon="mdi-trash-can-outline"
                      color="grey"
                      @click="onDeleteMovement(goal.id, m)"
                    />
                  </div>
                </q-item-section>
              </q-item>
              <q-item v-if="(savingsStore.movementsByGoal[goal.id] || []).length === 0">
                <q-item-section class="text-grey text-caption">Sin movimientos</q-item-section>
              </q-item>
            </q-list>
          </q-expansion-item>
        </q-card-section>
      </q-card>
    </div>

    <div v-else class="text-grey text-center q-mt-xl">Aún no tienes metas de ahorro.</div>

    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn fab color="primary" icon="mdi-plus" @click="showGoalDialog = true" />
    </q-page-sticky>

    <SavingsGoalFormDialog v-model="showGoalDialog" />
    <SavingsMovementDialog v-model="showMovementDialog" :goal="selectedGoal" />
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useSavingsStore } from '@/stores/savings'
import SavingsGoalFormDialog from '@/components/SavingsGoalFormDialog.vue'
import SavingsMovementDialog from '@/components/SavingsMovementDialog.vue'
import { formatAmount } from '@/lib/currency'

const $q = useQuasar()
const savingsStore = useSavingsStore()
const showGoalDialog = ref(false)
const showMovementDialog = ref(false)
const selectedGoal = ref(null)

onMounted(() => {
  savingsStore.loadGoals()
})

function onMove(goal) {
  selectedGoal.value = goal
  showMovementDialog.value = true
}

function onDeleteMovement(goalId, movement) {
  $q.dialog({
    title: 'Eliminar movimiento',
    message: `¿Eliminar este ${movement.type === 'deposit' ? 'depósito' : 'retiro'} de ${formatAmount(movement)}?`,
    cancel: true,
    persistent: true,
  }).onOk(async () => {
    try {
      await savingsStore.deleteMovement({ goalId, movementId: movement.id })
    } catch (err) {
      $q.notify({ type: 'negative', message: err.message })
    }
  })
}
</script>
