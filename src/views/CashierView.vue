<script setup>
import { ref, computed, onMounted } from 'vue'
import { useOrdersStore } from '@/stores/orders'
import { useOrderItemsStore } from '@/stores/orderItems'
import { useBooksStore } from '@/stores/books'
import { useBranchesStore } from '@/stores/branches'
import { useInventoryStore } from '@/stores/inventory'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { formatCurrency } from '@/utils/format'

const ordersStore = useOrdersStore()
const orderItemsStore = useOrderItemsStore()
const booksStore = useBooksStore()
const branchesStore = useBranchesStore()
const inventoryStore = useInventoryStore()
const authStore = useAuthStore()
const appStore = useAppStore()

const selectedBranch = ref('')
const searchQuery = ref('')
const cart = ref([])
const submitting = ref(false)

const branchList = computed(() => branchesStore.list)
const bookList = computed(() => booksStore.list)

const filteredBooks = computed(() => {
  let items = bookList.value
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    items = items.filter(
      (book) =>
        (book.title || '').toLowerCase().includes(q) ||
        (book.author || '').toLowerCase().includes(q) ||
        (book.genre || '').toLowerCase().includes(q)
    )
  }
  return items
})

const stockFor = (bookId) => {
  if (!selectedBranch.value) return 0
  const item = inventoryStore.list.find(
    (i) => String(i.bookId) === String(bookId) && String(i.branchId) === String(selectedBranch.value)
  )
  return Number(item?.quantity) || 0
}

const cartQty = (bookId) => {
  const entry = cart.value.find((c) => String(c.bookId) === String(bookId))
  return entry?.quantity || 0
}

const availableStock = (bookId) => Math.max(0, stockFor(bookId) - cartQty(bookId))

const total = computed(() =>
  cart.value.reduce((sum, c) => sum + Number(c.price) * c.quantity, 0)
)

const cartCount = computed(() => cart.value.reduce((sum, c) => sum + c.quantity, 0))

const addToCart = (book) => {
  if (!selectedBranch.value) {
    appStore.showNotification('Сначала выберите филиал', 'error')
    return
  }
  if (availableStock(book.id) <= 0) {
    appStore.showNotification('Недостаточно товара на складе', 'error')
    return
  }
  const entry = cart.value.find((c) => String(c.bookId) === String(book.id))
  if (entry) {
    entry.quantity += 1
  } else {
    cart.value.push({ bookId: book.id, title: book.title, price: Number(book.price) || 0, quantity: 1 })
  }
}

const changeQty = (bookId, delta) => {
  const entry = cart.value.find((c) => String(c.bookId) === String(bookId))
  if (!entry) return
  const next = entry.quantity + delta
  if (next <= 0) {
    cart.value = cart.value.filter((c) => String(c.bookId) !== String(bookId))
    return
  }
  if (next > stockFor(bookId)) {
    appStore.showNotification('Недостаточно товара на складе', 'error')
    return
  }
  entry.quantity = next
}

const submitOrder = async () => {
  if (cart.value.length === 0) {
    appStore.showNotification('Корзина пуста', 'error')
    return
  }
  if (!selectedBranch.value) {
    appStore.showNotification('Не выбран филиал', 'error')
    return
  }
  submitting.value = true
  try {
    const order = await ordersStore.create({
      userId: authStore.user?.id,
      branchId: Number(selectedBranch.value),
      total: total.value,
      status: 'new',
    })
    for (const item of cart.value) {
      await orderItemsStore.create({
        orderId: order.id,
        bookId: item.bookId,
        quantity: item.quantity,
        price: item.price,
      })
      const inv = inventoryStore.list.find(
        (i) => String(i.bookId) === String(item.bookId) && String(i.branchId) === String(selectedBranch.value)
      )
      if (inv) {
        await inventoryStore.update(inv.id, { quantity: Math.max(0, Number(inv.quantity) - item.quantity) })
      }
    }
    appStore.showNotification(`Заказ №${order.id} создан — ${formatCurrency(total.value)}`)
    cart.value = []
  } catch (e) {
    appStore.showNotification('Ошибка создания заказа', 'error')
  } finally {
    submitting.value = false
  }
}

const ORDER_STATUS_META = {
  new: { label: 'Новый', cls: 'bg-indigo-50 text-indigo-700' },
  processing: { label: 'В обработке', cls: 'bg-amber-50 text-amber-700' },
  completed: { label: 'Завершен', cls: 'bg-emerald-50 text-emerald-700' },
  cancelled: { label: 'Отменен', cls: 'bg-red-50 text-red-700' },
}

const statusOf = (order) => ORDER_STATUS_META[order.status] || { label: order.status || '—', cls: 'bg-slate-100 text-slate-600' }

const myRecentOrders = computed(() => {
  if (!authStore.user?.id) return []
  return ordersStore.list
    .filter((o) => String(o.userId) === String(authStore.user.id))
    .slice(-6)
    .reverse()
})

const selectedBranchName = computed(() =>
  branchList.value.find((b) => String(b.id) === String(selectedBranch.value))?.name || ''
)

onMounted(async () => {
  await Promise.all([
    booksStore.fetchAll(),
    branchesStore.fetchAll(),
    inventoryStore.fetchAll(),
    ordersStore.fetchAll(),
    orderItemsStore.fetchAll(),
  ])
  if (branchList.value.length > 0) {
    selectedBranch.value = String(branchList.value[0].id)
  }
})
</script>

<template>
  <div class="space-y-6">
    <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div class="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="p-5 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Поиск книги по названию, автору или жанру..."
            class="flex-1 min-w-[200px] px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
          <select
            v-model="selectedBranch"
            class="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Филиал...</option>
            <option v-for="branch in branchList" :key="branch.id" :value="String(branch.id)">
              {{ branch.name }}
            </option>
          </select>
        </div>

        <div v-if="filteredBooks.length === 0" class="p-10 text-center text-sm text-slate-500">
          Ничего не найдено
        </div>
        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
          <div
            v-for="book in filteredBooks"
            :key="book.id"
            class="rounded-xl border border-slate-200 p-4 flex flex-col gap-2 transition-colors hover:border-indigo-300"
          >
            <div class="min-w-0">
              <div class="font-medium text-slate-800 text-sm leading-snug truncate">{{ book.title }}</div>
              <div class="text-xs text-slate-500 mt-0.5">{{ book.author || '—' }}</div>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-slate-900">{{ formatCurrency(book.price) }}</span>
              <span
                class="text-[11px] font-medium px-2 py-0.5 rounded-full"
                :class="availableStock(book.id) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'"
              >
                {{ availableStock(book.id) <= 0 && !selectedBranch ? 'нет данных' : `в наличии: ${availableStock(book.id)}` }}
              </span>
            </div>
            <button
              @click="addToCart(book)"
              :disabled="availableStock(book.id) <= 0 || !selectedBranch"
              class="mt-auto w-full px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
            >
              {{ availableStock(book.id) > 0 ? '+ В корзину' : 'Нет в наличии' }}
            </button>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div class="p-5 border-b border-slate-100">
          <h2 class="text-base font-semibold text-slate-900">Корзина заказа</h2>
          <div class="text-xs text-slate-500 mt-0.5" v-if="selectedBranchName">
            Филиал: {{ selectedBranchName }}
          </div>
        </div>

        <div class="flex-1 p-4 space-y-2">
          <div v-if="cart.length === 0" class="py-10 text-center text-sm text-slate-400">
            Корзина пуста
            <div class="text-xs mt-1">Добавьте книги из каталога</div>
          </div>
          <div
            v-for="item in cart"
            :key="item.bookId"
            class="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2"
          >
            <div class="min-w-0">
              <div class="text-sm font-medium text-slate-800 truncate">{{ item.title }}</div>
              <div class="text-xs text-slate-500">{{ formatCurrency(item.price) }} × {{ item.quantity }}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                @click="changeQty(item.bookId, -1)"
                class="h-6 w-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-sm leading-none"
              >
                −
              </button>
              <span class="text-sm font-medium text-slate-800 w-6 text-center">{{ item.quantity }}</span>
              <button
                @click="changeQty(item.bookId, 1)"
                class="h-6 w-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-sm leading-none"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div class="p-4 border-t border-slate-100 bg-slate-50">
          <div class="flex items-center justify-between mb-1">
            <span class="text-sm text-slate-500">Позиций: {{ cartCount }}</span>
            <span class="text-sm text-slate-500">{{ cart.length }} кн.</span>
          </div>
          <div class="flex items-center justify-between mb-3">
            <span class="text-sm font-medium text-slate-600">Итого</span>
            <span class="text-xl font-bold text-slate-900">{{ formatCurrency(total) }}</span>
          </div>
          <button
            @click="submitOrder"
            :disabled="submitting || cart.length === 0"
            class="w-full px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {{ submitting ? 'Оформление...' : 'Оформить заказ' }}
          </button>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="p-5 border-b border-slate-100 flex items-center justify-between">
        <h2 class="text-base font-semibold text-slate-900">Мои последние заказы</h2>
      </div>
      <table class="min-w-full text-sm text-left">
        <thead class="bg-slate-50 text-slate-500">
          <tr>
            <th class="px-4 py-3 font-medium">№</th>
            <th class="px-4 py-3 font-medium">Дата</th>
            <th class="px-4 py-3 font-medium">Филиал</th>
            <th class="px-4 py-3 font-medium">Сумма</th>
            <th class="px-4 py-3 font-medium">Статус</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="order in myRecentOrders" :key="order.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 font-medium text-indigo-700">#{{ order.id }}</td>
            <td class="px-4 py-3 text-slate-600">{{ new Date(order.createdAt).toLocaleString('ru-RU') }}</td>
            <td class="px-4 py-3 text-slate-700">
              {{ branchList.find((b) => b.id === order.branchId)?.name || `ID ${order.branchId}` }}
            </td>
            <td class="px-4 py-3 font-semibold text-slate-900">{{ formatCurrency(order.total) }}</td>
            <td class="px-4 py-3">
              <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium" :class="statusOf(order).cls">
                {{ statusOf(order).label }}
              </span>
            </td>
          </tr>
          <tr v-if="myRecentOrders.length === 0">
            <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-500">Заказов пока нет</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>