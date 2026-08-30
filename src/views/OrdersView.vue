<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useOrdersStore } from '@/stores/orders'
import { useOrderItemsStore } from '@/stores/orderItems'
import { useBooksStore } from '@/stores/books'
import { useUsersStore } from '@/stores/users'
import { useBranchesStore } from '@/stores/branches'
import { usePermissions } from '@/composables/usePermissions'
import { useAppStore } from '@/stores/app'
import StatCard from '@/components/StatCard.vue'
import { formatCurrency, formatDateTime } from '@/utils/format'

const router = useRouter()
const ordersStore = useOrdersStore()
const orderItemsStore = useOrderItemsStore()
const booksStore = useBooksStore()
const usersStore = useUsersStore()
const branchesStore = useBranchesStore()
const appStore = useAppStore()
const permissions = usePermissions()

const searchQuery = ref('')
const selectedStatus = ref('')
const selectedOrder = ref(null)

const STATUS_OPTIONS = [
  { value: 'new', label: 'Новый' },
  { value: 'processing', label: 'В обработке' },
  { value: 'completed', label: 'Завершен' },
  { value: 'cancelled', label: 'Отменен' },
]

const STATUS_META = {
  new: { label: 'Новый', cls: 'bg-indigo-50 text-indigo-700' },
  processing: { label: 'В обработке', cls: 'bg-amber-50 text-amber-700' },
  completed: { label: 'Завершен', cls: 'bg-emerald-50 text-emerald-700' },
  cancelled: { label: 'Отменен', cls: 'bg-red-50 text-red-700' },
}

const totalRevenue = computed(() =>
  ordersStore.list
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0)
)
const completedCount = computed(() =>
  ordersStore.list.filter((o) => o.status === 'completed').length
)
const processingCount = computed(() =>
  ordersStore.list.filter((o) => o.status === 'processing').length
)
const newCount = computed(() => ordersStore.list.filter((o) => o.status === 'new').length)

const filteredOrders = computed(() => {
  let items = ordersStore.list
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    items = items.filter((order) => String(order.id).includes(q))
  }
  if (selectedStatus.value) {
    items = items.filter((order) => order.status === selectedStatus.value)
  }
  return items
})

const getUserName = (userId) => {
  const user = usersStore.list.find((u) => u.id === userId)
  return user ? `${user.lastName} ${user.firstName}` : `ID ${userId}`
}

const getBranchName = (branchId) => {
  const branch = branchesStore.list.find((b) => b.id === branchId)
  return branch?.name || `ID ${branchId}`
}

const orderItems = (orderId) => orderItemsStore.list.filter((i) => i.orderId === orderId)

const itemTitle = (bookId) => {
  const book = booksStore.list.find((b) => b.id === bookId)
  return book?.title || `ID ${bookId}`
}

const statusMeta = (status) => STATUS_META[status] || { label: status || '—', cls: 'bg-slate-100 text-slate-600' }

const changeStatus = async (order, status) => {
  if (status === order.status) return
  try {
    await ordersStore.update(order.id, { status })
    appStore.showNotification('Статус заказа обновлен')
  } catch (e) {
    appStore.showNotification('Ошибка обновления', 'error')
  }
}

const remove = async (id) => {
  if (!confirm('Удалить заказ?')) return
  try {
    await ordersStore.remove(id)
    appStore.showNotification('Заказ удален')
  } catch (e) {
    appStore.showNotification('Ошибка удаления', 'error')
  }
}

const openDetails = (order) => {
  selectedOrder.value = order
}

onMounted(async () => {
  await Promise.all([
    ordersStore.fetchAll(),
    orderItemsStore.fetchAll(),
    booksStore.fetchAll(),
    usersStore.fetchAll(),
    branchesStore.fetchAll(),
  ])
})
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard icon="💰" label="Выручка" :value="formatCurrency(totalRevenue)" accent="emerald" hint="без отменённых" />
      <StatCard icon="🧾" label="Всего заказов" :value="ordersStore.list.length" accent="indigo" />
      <StatCard icon="🆕" label="Новых" :value="newCount" accent="sky" />
      <StatCard icon="⏳" label="В обработке / Завершено" :value="`${processingCount} / ${completedCount}`" accent="violet" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div class="flex flex-wrap items-center gap-3">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Поиск по номеру заказа..."
          class="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <select
          v-model="selectedStatus"
          class="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option value="">Все статусы</option>
          <option v-for="s in STATUS_OPTIONS" :key="s.value" :value="s.value">{{ s.label }}</option>
        </select>
        <button
          v-if="permissions.can('orders.create')"
          @click="router.push({ name: 'cashier' })"
          class="ml-auto px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
        >
          + Создать заказ
        </button>
      </div>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="min-w-full text-sm text-left">
        <thead class="bg-slate-50 text-slate-500">
          <tr>
            <th class="px-4 py-3 font-medium">№</th>
            <th class="px-4 py-3 font-medium">Сотрудник</th>
            <th class="px-4 py-3 font-medium">Филиал</th>
            <th class="px-4 py-3 font-medium">Сумма</th>
            <th class="px-4 py-3 font-medium">Статус</th>
            <th class="px-4 py-3 font-medium">Дата</th>
            <th class="px-4 py-3 font-medium">Действия</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="order in filteredOrders" :key="order.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 font-medium text-indigo-700 cursor-pointer" @click="openDetails(order)">#{{ order.id }}</td>
            <td class="px-4 py-3 text-slate-800">{{ getUserName(order.userId) }}</td>
            <td class="px-4 py-3 text-slate-700">{{ getBranchName(order.branchId) }}</td>
            <td class="px-4 py-3 font-semibold text-slate-900">{{ formatCurrency(order.total) }}</td>
            <td class="px-4 py-3">
              <select
                v-if="permissions.can('orders.update')"
                :value="order.status"
                @change="changeStatus(order, $event.target.value)"
                class="px-2 py-1 rounded-lg text-xs font-medium border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option v-for="s in STATUS_OPTIONS" :key="s.value" :value="s.value">{{ s.label }}</option>
              </select>
              <span
                v-else
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                :class="statusMeta(order.status).cls"
              >
                {{ statusMeta(order.status).label }}
              </span>
            </td>
            <td class="px-4 py-3 text-slate-500">{{ formatDateTime(order.createdAt) }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-2">
                <button
                  @click="openDetails(order)"
                  class="px-3 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Состав
                </button>
                <button
                  v-if="permissions.can('orders.delete')"
                  @click="remove(order.id)"
                  class="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                >
                  Удалить
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="filteredOrders.length === 0">
            <td colspan="7" class="px-4 py-10 text-center text-sm text-slate-500">Нет данных</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div
      v-if="selectedOrder"
      class="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-4"
      @click.self="selectedOrder = null"
    >
      <div class="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-modal-in">
        <div class="px-6 py-4 border-b border-slate-100 flex items-start justify-between">
          <div>
            <h3 class="text-base font-semibold text-slate-900">Заказ №{{ selectedOrder.id }}</h3>
            <div class="text-xs text-slate-500 mt-0.5">
              {{ getUserName(selectedOrder.userId) }} · {{ getBranchName(selectedOrder.branchId) }} ·
              {{ formatDateTime(selectedOrder.createdAt) }}
            </div>
          </div>
          <button
            @click="selectedOrder = null"
            class="h-8 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center"
          >
            ✕
          </button>
        </div>
        <div class="p-6">
          <div class="flex items-center gap-2 mb-4">
            <span
              class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
              :class="statusMeta(selectedOrder.status).cls"
            >
              {{ statusMeta(selectedOrder.status).label }}
            </span>
          </div>
          <table class="w-full text-sm text-left">
            <thead class="text-slate-500 text-xs">
              <tr>
                <th class="pb-2 font-medium">Товар</th>
                <th class="pb-2 font-medium text-right">Кол-во</th>
                <th class="pb-2 font-medium text-right">Цена</th>
                <th class="pb-2 font-medium text-right">Сумма</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="item in orderItems(selectedOrder.id)" :key="item.id">
                <td class="py-2 pr-2 text-slate-800">{{ itemTitle(item.bookId) }}</td>
                <td class="py-2 text-right text-slate-600">{{ item.quantity }}</td>
                <td class="py-2 text-right text-slate-600">{{ formatCurrency(item.price) }}</td>
                <td class="py-2 text-right font-medium text-slate-900">{{ formatCurrency(item.price * item.quantity) }}</td>
              </tr>
              <tr v-if="orderItems(selectedOrder.id).length === 0">
                <td colspan="4" class="py-4 text-center text-sm text-slate-500">Нет позиций</td>
              </tr>
            </tbody>
          </table>
          <div class="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span class="text-sm text-slate-600">Итого</span>
            <span class="text-lg font-bold text-slate-900">{{ formatCurrency(selectedOrder.total) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>