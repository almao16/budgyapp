<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated>
      <q-toolbar>
        <q-btn
          flat
          dense
          round
          icon="mdi-menu"
          aria-label="Menú"
          @click="drawerOpen = !drawerOpen"
        />
        <q-icon name="mdi-wallet-outline" size="24px" class="q-mx-sm" />
        <q-toolbar-title class="text-weight-bold">Budgy</q-toolbar-title>
        <q-badge v-if="!isOnline" color="warning" text-color="black" class="q-mr-sm">
          <q-icon name="mdi-wifi-off" size="14px" class="q-mr-xs" />
          Sin conexión
        </q-badge>
        <q-btn flat dense round icon="mdi-logout" aria-label="Cerrar sesión" @click="onLogout" />
      </q-toolbar>
    </q-header>

    <q-drawer v-model="drawerOpen" show-if-above bordered class="bg-secondary text-white">
      <div class="q-pa-md row items-center q-gutter-sm">
        <q-avatar color="white" text-color="secondary" icon="mdi-wallet-outline" size="40px" />
        <div class="text-h6 text-weight-bold">Budgy</div>
      </div>
      <q-separator dark />
      <q-list class="q-pa-sm">
        <q-item
          v-for="link in links"
          :key="link.to"
          v-ripple
          clickable
          :to="link.to"
          exact
          active-class="bg-white text-secondary text-weight-bold"
          class="rounded-borders q-mb-xs"
          @click="drawerOpen = false"
        >
          <q-item-section avatar>
            <q-icon :name="link.icon" :color="$route.path === link.to ? 'secondary' : 'white'" />
          </q-item-section>
          <q-item-section>{{ link.label }}</q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container :style="backgroundStyle">
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUserSettingsStore } from '@/stores/userSettings'
import { useOnline } from '@/composables/useOnline'

const router = useRouter()
const authStore = useAuthStore()
const userSettingsStore = useUserSettingsStore()
const drawerOpen = ref(false)
const { isOnline } = useOnline()

const backgroundStyle = computed(() => {
  if (!userSettingsStore.backgroundUrl) return { backgroundColor: '#eeeeee', minHeight: '100vh' }
  return {
    backgroundImage: `linear-gradient(rgba(238, 238, 238, 0.88), rgba(238, 238, 238, 0.88)), url(${userSettingsStore.backgroundUrl})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    minHeight: '100vh',
  }
})

const links = [
  { to: '/', icon: 'mdi-home-variant-outline', label: 'Inicio' },
  { to: '/historial', icon: 'mdi-history', label: 'Historial' },
  { to: '/fijos', icon: 'mdi-receipt-text-outline', label: 'Gastos fijos' },
  { to: '/deudas', icon: 'mdi-credit-card-outline', label: 'Deudas' },
  { to: '/ahorros', icon: 'mdi-piggy-bank-outline', label: 'Ahorros' },
  { to: '/deseos', icon: 'mdi-cart-outline', label: 'Lista de deseos' },
  { to: '/reportes', icon: 'mdi-chart-bar', label: 'Reportes' },
  { to: '/ajustes', icon: 'mdi-cog-outline', label: 'Ajustes' },
]

async function onLogout() {
  await authStore.signOut()
  router.push('/login')
}
</script>
