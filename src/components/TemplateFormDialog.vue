<template>
  <q-dialog v-model="show" @show="onShow">
    <q-card style="min-width: 320px" class="rounded-borders">
      <q-card-section class="row items-center q-gutter-sm">
        <q-avatar color="primary" text-color="white" icon="mdi-receipt-text-outline" size="36px" />
        <div class="text-h6 text-weight-bold">
          {{ template ? 'Editar gasto fijo' : 'Nuevo gasto fijo' }}
        </div>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <q-input v-model="name" outlined label="Nombre" hint="Ej. Alquiler, Internet" autofocus />
        <CurrencyAmountInput v-model:amount="amount" v-model:currency="currency" label="Monto" />
        <div class="q-gutter-xs">
          <q-chip
            v-for="cat in categories"
            :key="cat"
            clickable
            :icon="categoryIcon(cat)"
            :color="category === cat ? 'primary' : undefined"
            :text-color="category === cat ? 'white' : undefined"
            @click="category = category === cat ? null : cat"
          >
            {{ cat }}
          </q-chip>
        </div>
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat no-caps label="Cancelar" v-close-popup />
        <q-btn
          unelevated
          no-caps
          color="primary"
          :icon="template ? 'mdi-content-save-outline' : 'mdi-plus'"
          :label="template ? 'Guardar cambios' : 'Agregar'"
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
import { useTemplatesStore } from '@/stores/templates'
import CurrencyAmountInput from '@/components/CurrencyAmountInput.vue'
import { categoryIcon } from '@/lib/categoryIcons'

const props = defineProps({
  template: { type: Object, default: null },
})

const show = defineModel({ default: false })
const templatesStore = useTemplatesStore()
const $q = useQuasar()

const categories = ['Casa', 'Trabajo', 'Servicios', 'Suscripciones', 'Otros']

const name = ref('')
const amount = ref(null)
const currency = ref('USD')
const category = ref(null)
const loading = ref(false)

function onShow() {
  if (props.template) {
    name.value = props.template.name
    amount.value = Number(props.template.amount)
    currency.value = props.template.currency
    category.value = props.template.category
  } else {
    name.value = ''
    amount.value = null
    currency.value = 'USD'
    category.value = null
  }
}

async function onConfirm() {
  if (!name.value || !amount.value || amount.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingresa un nombre y un monto válido' })
    return
  }
  loading.value = true
  try {
    if (props.template) {
      await templatesStore.updateTemplate(props.template.id, {
        name: name.value,
        category: category.value,
        currency: currency.value,
        amount: amount.value,
      })
    } else {
      await templatesStore.createTemplate({
        name: name.value,
        category: category.value,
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
