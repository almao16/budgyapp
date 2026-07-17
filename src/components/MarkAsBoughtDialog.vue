<template>
  <q-dialog v-model="show">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="positive" text-color="white" icon="mdi-check-circle-outline" size="36px" />
        <div>
          <div class="text-h6 text-weight-bold">¿Cómo lo pagaste?</div>
          <div class="text-caption text-grey">{{ item?.name }}</div>
        </div>
      </q-card-section>
      <q-card-section class="q-gutter-sm">
        <q-item
          clickable
          v-ripple
          class="rounded-borders"
          @click="method = 'cash'"
          :class="method === 'cash' ? 'bg-green-1' : ''"
        >
          <q-item-section avatar>
            <q-icon name="mdi-cash" :color="method === 'cash' ? 'positive' : 'grey-7'" />
          </q-item-section>
          <q-item-section>
            <q-item-label>De contado</q-item-label>
            <q-item-label caption>Chin chin — pagaste todo de una vez</q-item-label>
          </q-item-section>
        </q-item>
        <q-item
          clickable
          v-ripple
          class="rounded-borders"
          @click="method = 'cashea'"
          :class="method === 'cashea' ? 'bg-red-1' : ''"
        >
          <q-item-section avatar>
            <q-icon
              name="mdi-credit-card-clock-outline"
              :color="method === 'cashea' ? 'negative' : 'grey-7'"
            />
          </q-item-section>
          <q-item-section>
            <q-item-label>Cashea</q-item-label>
            <q-item-label caption>A cuotas — se agrega a tus deudas</q-item-label>
          </q-item-section>
        </q-item>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-check"
          label="Confirmar"
          :disable="!method"
          :loading="loading"
          @click="onConfirm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useWishlistStore } from '@/stores/wishlist'

const props = defineProps({
  item: { type: Object, default: null },
})

const show = defineModel({ default: false })
const wishlistStore = useWishlistStore()
const $q = useQuasar()

const method = ref(null)
const loading = ref(false)

watch(show, (val) => {
  if (val) method.value = null
})

async function onConfirm() {
  loading.value = true
  try {
    await wishlistStore.markAsBought(props.item, method.value)
    show.value = false
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
