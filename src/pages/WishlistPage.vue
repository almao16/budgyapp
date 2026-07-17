<template>
  <q-page class="q-pa-md">
    <div class="text-h6 text-weight-bold q-mb-md row items-center q-gutter-sm">
      <q-icon name="mdi-cart-outline" color="accent" />
      Lista de deseos
    </div>

    <div v-if="wishlistStore.loading" class="flex flex-center" style="height: 40vh">
      <q-spinner size="40px" color="primary" />
    </div>

    <template v-else>
      <q-card
        v-if="wishlistStore.pendingItems.length"
        class="q-mb-md shadow-2 rounded-borders bg-accent text-white"
        style="max-width: 220px"
      >
        <q-card-section class="q-pa-md row items-center no-wrap q-gutter-sm">
          <q-icon name="mdi-cart-outline" size="28px" />
          <div>
            <div class="text-caption">Por comprar</div>
            <div class="text-h5 text-weight-bold">
              ${{ wishlistStore.pendingTotalUsd.toFixed(2) }}
            </div>
          </div>
        </q-card-section>
      </q-card>

      <q-list
        v-if="wishlistStore.pendingItems.length"
        bordered
        separator
        class="shadow-2 rounded-borders bg-white q-mb-md"
      >
        <q-item-label header class="text-weight-medium">Por comprar</q-item-label>
        <q-item v-for="item in wishlistStore.pendingItems" :key="item.id">
          <q-item-section avatar>
            <q-btn
              round
              outline
              color="grey-6"
              icon="mdi-checkbox-blank-circle-outline"
              size="sm"
              @click="onMarkBought(item)"
            />
          </q-item-section>
          <q-item-section class="cursor-pointer" @click="onEdit(item)">
            <q-item-label>{{ item.name }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <div class="row items-center q-gutter-xs">
              <span>{{ formatAmount(item) }}</span>
              <q-btn
                flat
                dense
                round
                size="sm"
                icon="mdi-pencil-outline"
                color="grey"
                @click="onEdit(item)"
              />
              <q-btn
                flat
                dense
                round
                size="sm"
                icon="mdi-trash-can-outline"
                color="grey"
                @click="onDelete(item)"
              />
            </div>
          </q-item-section>
        </q-item>
      </q-list>

      <q-list
        v-if="wishlistStore.boughtItems.length"
        bordered
        separator
        class="shadow-2 rounded-borders bg-white"
      >
        <q-item-label header class="text-weight-medium">Ya compradas</q-item-label>
        <q-item v-for="item in wishlistStore.boughtItems" :key="item.id">
          <q-item-section avatar>
            <q-btn round color="positive" icon="mdi-check" size="sm" @click="onUndoBought(item)">
              <q-tooltip>Deshacer</q-tooltip>
            </q-btn>
          </q-item-section>
          <q-item-section>
            <q-item-label class="text-strike text-grey-6">{{ item.name }}</q-item-label>
            <q-item-label caption>
              <q-chip
                dense
                size="sm"
                :color="item.payment_method === 'cashea' ? 'red-1' : 'green-1'"
                :text-color="item.payment_method === 'cashea' ? 'negative' : 'positive'"
                :icon="
                  item.payment_method === 'cashea' ? 'mdi-credit-card-clock-outline' : 'mdi-cash'
                "
              >
                {{ item.payment_method === 'cashea' ? 'Cashea' : 'De contado' }}
              </q-chip>
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <div class="row items-center q-gutter-xs">
              <span class="text-grey-6">{{ formatAmount(item) }}</span>
              <q-btn
                flat
                dense
                round
                size="sm"
                icon="mdi-trash-can-outline"
                color="grey"
                @click="onDelete(item)"
              />
            </div>
          </q-item-section>
        </q-item>
      </q-list>

      <div v-if="!wishlistStore.items.length" class="text-grey text-center q-mt-xl">
        Aún no tienes nada en tu lista de deseos.
      </div>
    </template>

    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn fab color="primary" icon="mdi-plus" @click="onCreate" />
    </q-page-sticky>

    <WishlistItemFormDialog v-model="showFormDialog" :item="editingItem" />
    <MarkAsBoughtDialog v-model="showBoughtDialog" :item="selectedItem" />
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useWishlistStore } from '@/stores/wishlist'
import WishlistItemFormDialog from '@/components/WishlistItemFormDialog.vue'
import MarkAsBoughtDialog from '@/components/MarkAsBoughtDialog.vue'
import { formatAmount } from '@/lib/currency'

const $q = useQuasar()
const wishlistStore = useWishlistStore()
const showFormDialog = ref(false)
const showBoughtDialog = ref(false)
const editingItem = ref(null)
const selectedItem = ref(null)

onMounted(() => {
  wishlistStore.loadItems()
})

function onCreate() {
  editingItem.value = null
  showFormDialog.value = true
}

function onEdit(item) {
  editingItem.value = item
  showFormDialog.value = true
}

function onMarkBought(item) {
  selectedItem.value = item
  showBoughtDialog.value = true
}

async function onUndoBought(item) {
  try {
    await wishlistStore.markAsPending(item.id)
  } catch (err) {
    $q.notify({ type: 'negative', message: err.message })
  }
}

function onDelete(item) {
  $q.dialog({
    title: 'Eliminar deseo',
    message: `¿Eliminar "${item.name}" de tu lista?`,
    cancel: true,
    persistent: true,
  }).onOk(() => {
    wishlistStore.deleteItem(item.id)
  })
}
</script>
