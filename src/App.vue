<template>
  <router-view />
  <PinGateDialog
    :show="
      authStore.isAuthenticated && userSettingsStore.pinRequired && !userSettingsStore.unlocked
    "
  />
</template>

<script setup>
import { useAuthStore } from '@/stores/auth'
import { useUserSettingsStore } from '@/stores/userSettings'
import PinGateDialog from '@/components/PinGateDialog.vue'

const authStore = useAuthStore()
const userSettingsStore = useUserSettingsStore()
</script>
