<template>
  <q-dialog :model-value="show" persistent maximized>
    <q-card class="flex flex-center column bg-grey-2">
      <q-avatar
        color="primary"
        text-color="white"
        icon="mdi-lock-outline"
        size="56px"
        class="q-mb-md"
      />
      <div class="text-h6 text-weight-bold q-mb-md">Ingresa tu PIN</div>
      <div class="q-mb-md" style="min-height: 24px">
        <q-icon
          v-for="i in 4"
          :key="i"
          name="mdi-circle"
          size="12px"
          class="q-mx-xs"
          :color="i <= pin.length ? 'primary' : 'grey-4'"
        />
      </div>
      <div v-if="error" class="text-negative text-caption q-mb-md">PIN incorrecto</div>

      <div style="max-width: 280px" class="full-width q-px-md">
        <div class="row q-col-gutter-sm">
          <div v-for="n in 9" :key="n" class="col-4">
            <q-btn
              round
              unelevated
              size="lg"
              color="white"
              text-color="black"
              class="full-width"
              :label="String(n)"
              @click="press(String(n))"
            />
          </div>
          <div class="col-4" />
          <div class="col-4">
            <q-btn
              round
              unelevated
              size="lg"
              color="white"
              text-color="black"
              class="full-width"
              label="0"
              @click="press('0')"
            />
          </div>
          <div class="col-4">
            <q-btn
              round
              flat
              size="lg"
              icon="mdi-backspace-outline"
              class="full-width"
              @click="backspace"
            />
          </div>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { useUserSettingsStore } from '@/stores/userSettings'

defineProps({
  show: { type: Boolean, default: false },
})

const userSettingsStore = useUserSettingsStore()
const pin = ref('')
const error = ref(false)

async function press(digit) {
  if (pin.value.length >= 4) return
  error.value = false
  pin.value += digit
  if (pin.value.length === 4) {
    const ok = await userSettingsStore.verifyPin(pin.value)
    if (!ok) {
      error.value = true
      pin.value = ''
    } else {
      pin.value = ''
    }
  }
}

function backspace() {
  pin.value = pin.value.slice(0, -1)
}
</script>
