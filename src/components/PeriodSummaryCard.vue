<template>
  <q-card class="q-mb-md shadow-3 rounded-borders bg-primary text-white">
    <q-card-section class="q-pa-md">
      <div class="row items-center justify-between">
        <div class="row items-center q-gutter-xs text-grey-4">
          <q-icon name="mdi-wallet-outline" size="18px" />
          <div class="text-subtitle2 text-weight-medium">Periodo actual</div>
        </div>
        <q-btn
          flat
          dense
          round
          size="sm"
          icon="mdi-cash-plus"
          color="positive"
          @click="showAddIncome = true"
        >
          <q-tooltip>Agregar ingreso extra</q-tooltip>
        </q-btn>
      </div>
      <div class="row q-col-gutter-md q-mt-xs">
        <div class="col">
          <div class="text-caption text-grey-5">
            <q-icon name="mdi-cash-plus" size="14px" /> Ingreso
          </div>
          <div class="text-subtitle1">${{ periodStore.totalIncomeUsd.toFixed(2) }}</div>
        </div>
        <div class="col">
          <div class="text-caption text-grey-5">
            <q-icon name="mdi-cash-minus" size="14px" /> Gastado
          </div>
          <div class="text-subtitle1">${{ periodStore.periodSpent.toFixed(2) }}</div>
        </div>
        <div class="col">
          <div class="text-caption text-grey-5"><q-icon name="mdi-wallet" size="14px" /> Queda</div>
          <div
            class="text-subtitle1 text-weight-bold"
            :class="periodStore.periodRemaining < 0 ? 'text-red-4' : 'text-white'"
          >
            ${{ periodStore.periodRemaining.toFixed(2) }}
          </div>
        </div>
      </div>
      <div v-if="periodStore.incomeAdditionsTotal > 0" class="text-caption text-grey-5 q-mt-sm">
        Incluye ${{ periodStore.incomeAdditionsTotal.toFixed(2) }} en ingresos extra
      </div>
      <div v-if="periodStore.fixedTotal > 0" class="text-caption text-grey-5 q-mt-sm">
        De lo gastado, ${{ periodStore.fixedActualTotal.toFixed(2) }} son gastos fijos (tenías
        planeado ${{ periodStore.fixedTotal.toFixed(2) }})
      </div>
    </q-card-section>

    <AddIncomeDialog v-model="showAddIncome" />
  </q-card>
</template>

<script setup>
import { ref } from 'vue'
import { usePeriodStore } from '@/stores/period'
import AddIncomeDialog from '@/components/AddIncomeDialog.vue'

const periodStore = usePeriodStore()
const showAddIncome = ref(false)
</script>
