<template>
  <div
    v-if="debtsStore.activeDebts.length || savingsStore.goals.length"
    class="row q-col-gutter-sm q-mb-md"
  >
    <div v-if="debtsStore.activeDebts.length" class="col-6">
      <q-card class="shadow-2 rounded-borders cursor-pointer" @click="$router.push('/deudas')">
        <q-card-section class="q-pa-md row items-center no-wrap q-gutter-sm">
          <q-avatar color="red-1" text-color="negative" icon="mdi-credit-card-outline" />
          <div>
            <div class="text-caption text-grey-7">Deudas pendientes</div>
            <div class="text-h6 text-weight-bold text-negative">
              ${{ debtsStore.totalDebtUsd.toFixed(2) }}
            </div>
          </div>
        </q-card-section>
      </q-card>
    </div>
    <div v-if="savingsStore.goals.length" class="col-6">
      <q-card class="shadow-2 rounded-borders cursor-pointer" @click="$router.push('/ahorros')">
        <q-card-section class="q-pa-md row items-center no-wrap q-gutter-sm">
          <q-avatar color="green-1" text-color="positive" icon="mdi-piggy-bank-outline" />
          <div>
            <div class="text-caption text-grey-7">Ahorros</div>
            <div class="text-h6 text-weight-bold text-positive">
              ${{ savingsStore.totalSavingsUsd.toFixed(2) }}
            </div>
          </div>
        </q-card-section>
      </q-card>
    </div>
  </div>
</template>

<script setup>
import { useDebtsStore } from '@/stores/debts'
import { useSavingsStore } from '@/stores/savings'

const debtsStore = useDebtsStore()
const savingsStore = useSavingsStore()
</script>
