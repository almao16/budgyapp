import { saveSubscription, removeSubscription } from '@/services/pushSubscriptionsService'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)))
}

export async function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window
}

// navigator.serviceWorker.ready hangs forever if no service worker will
// ever be registered for this origin (e.g. plain `npm run dev`, no PWA
// mode) — check getRegistration() first, which resolves immediately either
// way, so we can fail fast with a clear message instead of hanging/silently
// leaving the UI in a "looks enabled but isn't saved" state.
async function requireActiveRegistration() {
  if (!('serviceWorker' in navigator)) return null
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration) return null
  return navigator.serviceWorker.ready
}

export async function getSubscription() {
  if (!(await isPushSupported())) return null
  const registration = await requireActiveRegistration()
  if (!registration) return null
  return registration.pushManager.getSubscription()
}

export async function subscribeToPush() {
  if (!(await isPushSupported())) {
    throw new Error('Este navegador no soporta notificaciones push')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Permiso de notificaciones denegado')
  }

  const registration = await requireActiveRegistration()
  if (!registration) {
    throw new Error(
      'Las notificaciones necesitan el modo PWA (instala la app, o pruébala con "npm run dev:pwa"). En el modo de desarrollo normal no están disponibles.',
    )
  }

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(import.meta.env.VITE_VAPID_PUBLIC_KEY),
  })

  await saveSubscription(subscription)
  return subscription
}

export async function unsubscribeFromPush() {
  const subscription = await getSubscription()
  if (!subscription) return
  await removeSubscription(subscription.endpoint)
  await subscription.unsubscribe()
}
