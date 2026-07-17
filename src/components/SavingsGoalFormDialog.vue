<template>
  <q-dialog v-model="show">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="positive" text-color="white" icon="mdi-piggy-bank-outline" size="36px" />
        <div class="text-h6 text-weight-bold">Nueva meta de ahorro</div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <q-input v-model="name" outlined label="Nombre" hint="Ej. Emergencias, Viaje" autofocus />
        <q-input
          v-model.number="targetAmountUsd"
          outlined
          type="number"
          label="Meta (opcional)"
          prefix="$"
          hint="Puedes dejarlo en blanco si no tienes un monto fijo en mente"
        />
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-plus"
          label="Crear"
          :loading="loading"
          @click="onConfirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import { useSavingsStore } from '@/stores/savings'

const show = defineModel({ default: false })
const savingsStore = useSavingsStore()
const $q = useQuasar()

const name = ref('')
const targetAmountUsd = ref(null)
const loading = ref(false)

async function onConfirm() {
  if (!name.value) {
    $q.notify({ type: 'negative', message: 'Ingresa un nombre para la meta' })
    return
  }
  loading.value = true
  try {
    await savingsStore.createGoal({ name: name.value, targetAmountUsd: targetAmountUsd.value })
    show.value = false
    name.value = ''
    targetAmountUsd.value = null
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
