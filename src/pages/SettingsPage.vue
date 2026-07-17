<template>
  <q-page class="q-pa-md">
    <div class="text-h6 text-weight-bold q-mb-md row items-center q-gutter-sm">
      <q-icon name="mdi-cog-outline" color="primary" />
      Ajustes
    </div>

    <q-card class="q-mb-md shadow-2 rounded-borders">
      <q-card-section class="q-pa-md">
        <div class="text-subtitle1 text-weight-medium row items-center q-gutter-xs">
          <q-icon name="mdi-bell-outline" size="20px" />
          Notificaciones
        </div>
        <div class="text-caption text-grey q-mb-sm">
          Avisos cuando se te acaba el presupuesto de la semana.
        </div>
        <div v-if="!pushSupported" class="text-caption text-grey">
          Tu navegador no soporta notificaciones push.
        </div>
        <q-toggle
          v-else
          v-model="pushEnabled"
          label="Activar notificaciones"
          color="primary"
          :disable="togglingPush"
          @update:model-value="onTogglePush"
        />
      </q-card-section>
    </q-card>

    <q-card class="q-mb-md shadow-2 rounded-borders">
      <q-card-section class="q-pa-md">
        <div class="text-subtitle1 text-weight-medium row items-center q-gutter-xs">
          <q-icon name="mdi-lock-outline" size="20px" />
          Bloqueo con PIN
        </div>
        <div class="text-caption text-grey q-mb-sm">
          Pide un PIN de 4 dígitos cada vez que abres la app, además de tu sesión.
        </div>

        <template v-if="userSettingsStore.pinRequired">
          <q-btn
            flat
            no-caps
            color="negative"
            icon="mdi-lock-off-outline"
            label="Quitar PIN"
            @click="onClearPin"
          />
        </template>
        <template v-else>
          <div class="row q-col-gutter-sm" style="max-width: 320px">
            <div class="col-6">
              <q-input
                v-model="newPin"
                outlined
                dense
                label="PIN (4 dígitos)"
                maxlength="4"
                mask="####"
              />
            </div>
            <div class="col-6">
              <q-input
                v-model="confirmPin"
                outlined
                dense
                label="Confirmar"
                maxlength="4"
                mask="####"
              />
            </div>
          </div>
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="mdi-lock-check-outline"
            label="Guardar PIN"
            class="q-mt-sm"
            :loading="savingPin"
            @click="onSavePin"
          />
        </template>
      </q-card-section>
    </q-card>

    <q-card class="q-mb-md shadow-2 rounded-borders">
      <q-card-section class="q-pa-md">
        <div class="text-subtitle1 text-weight-medium row items-center q-gutter-xs">
          <q-icon name="mdi-image-outline" size="20px" />
          Fondo personalizado
        </div>
        <div class="text-caption text-grey q-mb-sm">
          Elige una imagen de fondo para la app. Máximo 5 MB.
        </div>

        <div v-if="userSettingsStore.backgroundUrl" class="q-mb-sm">
          <q-img
            :src="userSettingsStore.backgroundUrl"
            style="max-width: 240px; height: 120px"
            class="rounded-borders"
            fit="cover"
          />
        </div>

        <div class="row q-gutter-sm items-center">
          <q-file
            v-model="backgroundFile"
            outlined
            dense
            accept="image/*"
            label="Elegir imagen"
            style="max-width: 260px"
            :loading="uploadingBackground"
            @update:model-value="onPickBackground"
          >
            <template #prepend><q-icon name="mdi-paperclip" /></template>
          </q-file>
          <q-btn
            v-if="userSettingsStore.backgroundUrl"
            flat
            no-caps
            color="negative"
            icon="mdi-image-off-outline"
            label="Quitar fondo"
            @click="onClearBackground"
          />
        </div>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import {
  isPushSupported,
  getSubscription,
  subscribeToPush,
  unsubscribeFromPush,
} from '@/lib/pushSubscribe'
import { useUserSettingsStore } from '@/stores/userSettings'

const $q = useQuasar()
const userSettingsStore = useUserSettingsStore()
const pushSupported = ref(false)
const pushEnabled = ref(false)
const togglingPush = ref(false)
const newPin = ref('')
const confirmPin = ref('')
const savingPin = ref(false)
const backgroundFile = ref(null)
const uploadingBackground = ref(false)

onMounted(async () => {
  pushSupported.value = await isPushSupported()
  if (pushSupported.value) {
    pushEnabled.value = !!(await getSubscription())
  }
  if (!userSettingsStore.loaded) {
    await userSettingsStore.loadSettings()
  }
})

async function onTogglePush(value) {
  togglingPush.value = true
  try {
    if (value) {
      await subscribeToPush()
    } else {
      await unsubscribeFromPush()
    }
  } catch (err) {
    pushEnabled.value = !value
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    togglingPush.value = false
  }
}

async function onSavePin() {
  if (!/^\d{4}$/.test(newPin.value)) {
    $q.notify({ type: 'negative', message: 'El PIN debe tener 4 dígitos' })
    return
  }
  if (newPin.value !== confirmPin.value) {
    $q.notify({ type: 'negative', message: 'Los PIN no coinciden' })
    return
  }
  savingPin.value = true
  try {
    await userSettingsStore.setPin(newPin.value)
    newPin.value = ''
    confirmPin.value = ''
    $q.notify({ type: 'positive', message: 'PIN activado' })
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    savingPin.value = false
  }
}

async function onClearPin() {
  try {
    await userSettingsStore.clearPin()
    $q.notify({ type: 'positive', message: 'PIN desactivado' })
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  }
}

async function onPickBackground(file) {
  if (!file) return
  if (file.size > 5 * 1024 * 1024) {
    $q.notify({ type: 'negative', message: 'La imagen no puede pesar más de 5 MB' })
    backgroundFile.value = null
    return
  }
  uploadingBackground.value = true
  try {
    await userSettingsStore.uploadBackground(file)
    $q.notify({ type: 'positive', message: 'Fondo actualizado' })
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    uploadingBackground.value = false
    backgroundFile.value = null
  }
}

async function onClearBackground() {
  try {
    await userSettingsStore.clearBackground()
    $q.notify({ type: 'positive', message: 'Fondo quitado' })
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  }
}
</script>
