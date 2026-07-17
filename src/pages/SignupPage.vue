<template>
  <div class="flex flex-center window-height bg-grey-2 q-pa-md">
    <q-card style="width: 100%; max-width: 380px" class="shadow-3 rounded-borders">
      <q-card-section class="q-pa-lg">
        <div class="flex flex-center column q-mb-lg">
          <q-avatar color="primary" text-color="white" icon="mdi-wallet-outline" size="56px" />
          <div class="text-h5 text-center text-weight-bold q-mt-sm">Crear cuenta</div>
        </div>
        <q-form class="q-gutter-md" @submit.prevent="onSubmit">
          <q-input
            v-model="email"
            outlined
            type="email"
            label="Correo"
            :rules="[(val) => !!val || 'Requerido']"
            autofocus
          >
            <template #prepend><q-icon name="mdi-email-outline" /></template>
          </q-input>
          <q-input
            v-model="password"
            outlined
            type="password"
            label="Contraseña"
            hint="Mínimo 6 caracteres"
            :rules="[(val) => (val && val.length >= 6) || 'Mínimo 6 caracteres']"
          >
            <template #prepend><q-icon name="mdi-lock-outline" /></template>
          </q-input>
          <div v-if="errorMessage" class="text-negative text-caption">{{ errorMessage }}</div>
          <q-btn
            type="submit"
            color="primary"
            label="Registrarme"
            icon="mdi-account-plus-outline"
            class="full-width q-py-sm"
            unelevated
            no-caps
            :loading="loading"
          />
        </q-form>
        <div class="text-center q-mt-lg">
          <router-link to="/login">¿Ya tienes cuenta? Entra</router-link>
        </div>
      </q-card-section>
    </q-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

async function onSubmit() {
  loading.value = true
  errorMessage.value = ''
  try {
    await authStore.signUp(email.value, password.value)
    router.push('/')
  } catch (err) {
    errorMessage.value = err.message
  } finally {
    loading.value = false
  }
}
</script>
