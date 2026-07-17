<template>
  <q-dialog v-model="show" @show="onShow">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="accent" text-color="white" icon="mdi-cart-outline" size="36px" />
        <div class="text-h6 text-weight-bold">
          {{ item ? 'Editar deseo' : 'Nuevo deseo' }}
        </div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <q-input
          v-model="name"
          outlined
          label="¿Qué quieres comprar?"
          hint="Ej. Zapatos, celular"
          autofocus
        />
        <CurrencyAmountInput
          v-model:amount="amount"
          v-model:currency="currency"
          label="Precio aproximado"
        />
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          :icon="item ? 'mdi-content-save-outline' : 'mdi-plus'"
          :label="item ? 'Guardar cambios' : 'Agregar'"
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
import { useWishlistStore } from '@/stores/wishlist'
import CurrencyAmountInput from '@/components/CurrencyAmountInput.vue'

const props = defineProps({
  item: { type: Object, default: null },
})

const show = defineModel({ default: false })
const wishlistStore = useWishlistStore()
const $q = useQuasar()

const name = ref('')
const amount = ref(null)
const currency = ref('USD')
const loading = ref(false)

function onShow() {
  if (props.item) {
    name.value = props.item.name
    amount.value = Number(props.item.amount)
    currency.value = props.item.currency
  } else {
    name.value = ''
    amount.value = null
    currency.value = 'USD'
  }
}

async function onConfirm() {
  if (!name.value || !amount.value || amount.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingresa qué quieres comprar y un precio válido' })
    return
  }
  loading.value = true
  try {
    if (props.item) {
      await wishlistStore.updateItem(props.item.id, {
        name: name.value,
        currency: currency.value,
        amount: amount.value,
      })
    } else {
      await wishlistStore.createItem({
        name: name.value,
        currency: currency.value,
        amount: amount.value,
      })
    }
    show.value = false
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  } finally {
    loading.value = false
  }
}
</script>
