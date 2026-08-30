<script setup>
import { ref, computed, onMounted } from 'vue'
import { useBranchesStore } from '@/stores/branches'
import { useBooksStore } from '@/stores/books'
import { useInventoryStore } from '@/stores/inventory'
import { useOrdersStore } from '@/stores/orders'
import { useShiftsStore } from '@/stores/shifts'
import { useTransactionsStore } from '@/stores/transactions'
import { useUsersStore } from '@/stores/users'
import { useAuthStore } from '@/stores/auth'
import StatCard from '@/components/StatCard.vue'
import { formatCurrency, formatDateTime } from '@/utils/format'

const branchesStore = useBranchesStore()
const booksStore = useBooksStore()
const inventoryStore = useInventoryStore()
const ordersStore = useOrdersStore()
const shiftsStore = useShiftsStore()
const transactionsStore = useTransactionsStore()
const usersStore = useUsersStore()
const authStore = useAuthStore()

const loading = ref(true)

const totalRevenue = computed(() =>
  ordersStore.list
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, order) => sum + (Number(order.total) || 0), 0)
)
const totalOrders = computed(() => ordersStore.list.filter((o) => o.status !== 'cancelled').length)
const totalBooks = computed(() => booksStore.list.length)
const totalUnits = computed(() =>
  inventoryStore.list.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
)
const totalBranches = computed(() => branchesStore.list.length)
const totalIncome = computed(() =>
  transactionsStore.list
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
)
const totalExpense = computed(() =>
  transactionsStore.list
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
)
const profit = computed(() => totalIncome.value - totalExpense.value)

const lowStock = computed(() =>
  inventoryStore.list
    .filter((item) => Number(item.quantity) <= 10)
    .sort((a, b) => a.quantity - b.quantity)
    .slice(0, 6)
)

const recentOrders = computed(() => ordersStore.list.slice(-5).reverse())

const revenueByDay = computed(() => {
  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    days.push({ key: d.toISOString().slice(0, 10), date: d, total: 0 })
  }
  ordersStore.list.forEach((order) => {
    if (order.status === 'cancelled' || !order.createdAt) return
    const key = new Date(order.createdAt).toISOString().slice(0, 10)
    const day = days.find((d) => d.key === key)
    if (day) day.total += Number(order.total) || 0
  })
  return days
})

const maxDayRevenue = computed(() =>
  Math.max(1, ...revenueByDay.value.map((d) => d.total))
)

const dayLabel = (date) => {
  const today = new Date()
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const todayMid = new Date(today)
  todayMid.setHours(0, 0, 0, 0)
  const diff = Math.round((todayMid - d) / 86400000)
  if (diff === 0) return 'Сегодня'
  if (diff === 1) return 'Вчера'
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
}

const revenueByBranch = computed(() => {
  return branchesStore.list
    .map((branch) => ({
      ...branch,
      total: ordersStore.list
        .filter((o) => o.branchId === branch.id && o.status !== 'cancelled')
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    }))
    .sort((a, b) => b.total - a.total)
})

const maxBranchRevenue = computed(() =>
  Math.max(1, ...revenueByBranch.value.map((b) => b.total))
)

const bookLabel = (bookId) => {
  const book = booksStore.list.find((b) => b.id === bookId)
  return book?.title || `ID ${bookId}`
}

onMounted(async () => {
  await Promise.allSettled([
    branchesStore.fetchAll(),
    booksStore.fetchAll(),
    inventoryStore.fetchAll(),
    ordersStore.fetchAll(),
    shiftsStore.fetchAll(),
    transactionsStore.fetchAll(),
    usersStore.fetchAll(),
  ])
  loading.value = false
})
</script>

<template>
  <div class="space-y-6">
    <div v-if="loading" class="flex items-center justify-center h-64">
      <div class="text-slate-500">Загрузка аналитических данных...</div>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="💰" label="Выручка" :value="formatCurrency(totalRevenue)" accent="emerald" />
        <StatCard icon="📈" label="Прибыль" :value="formatCurrency(profit)" accent="violet" />
        <StatCard icon="🧾" label="Заказов" :value="totalOrders" accent="indigo" />
        <StatCard icon="📚" label="Товаров на складе" :value="`${totalUnits} шт.`" accent="amber" />
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-semibold text-slate-900">Выручка по дням</h3>
            <span class="text-xs text-slate-500">за 7 дней</span>
          </div>
          <div class="flex items-end gap-3 h-48">
            <div
              v-for="day in revenueByDay"
              :key="day.key"
              class="flex-1 flex flex-col items-center justify-end gap-2"
            >
              <span class="text-[11px] font-medium text-slate-700">{{ formatCurrency(day.total) }}</span>
              <div
                class="w-full max-w-[52px] rounded-t-lg transition-all"
                :class="day.total > 0 ? 'bg-indigo-500 hover:bg-indigo-600' : 'bg-slate-100'"
                :style="{ height: `${Math.max(4, (day.total / maxDayRevenue) * 100)}%` }"
              ></div>
              <span class="text-[11px] text-slate-500">{{ dayLabel(day.date) }}</span>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 class="text-base font-semibold text-slate-900 mb-4">Выручка по филиалам</h3>
          <div class="space-y-4">
            <div v-for="branch in revenueByBranch" :key="branch.id">
              <div class="flex items-center justify-between text-sm mb-1">
                <span class="font-medium text-slate-700">{{ branch.name }}</span>
                <span class="font-semibold text-slate-900">{{ formatCurrency(branch.total) }}</span>
              </div>
              <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  class="h-full rounded-full bg-emerald-500"
                  :style="{ width: `${(branch.total / maxBranchRevenue) * 100}%` }"
                ></div>
              </div>
            </div>
            <div v-if="revenueByBranch.length === 0" class="text-sm text-slate-500">Нет данных</div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 class="text-base font-semibold text-slate-900 mb-4">Последние заказы</h3>
          <div v-if="recentOrders.length === 0" class="text-sm text-slate-500">Нет заказов</div>
          <ul v-else class="space-y-3">
            <li
              v-for="order in recentOrders"
              :key="order.id"
              class="flex items-center justify-between text-sm rounded-lg border border-slate-100 px-3 py-2"
            >
              <div>
                <div class="font-medium text-slate-800">Заказ #{{ order.id }}</div>
                <div class="text-xs text-slate-500">{{ formatDateTime(order.createdAt) }}</div>
              </div>
              <span class="font-semibold text-slate-900">{{ formatCurrency(order.total) }}</span>
            </li>
          </ul>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 class="text-base font-semibold text-slate-900 mb-4">Контроль остатков</h3>
          <div v-if="lowStock.length === 0" class="text-sm text-slate-500">Остатков достаточно</div>
          <ul v-else class="space-y-2">
            <li
              v-for="item in lowStock"
              :key="item.id"
              class="flex items-center justify-between text-sm rounded-lg border border-slate-100 px-3 py-2"
            >
              <div class="min-w-0">
                <div class="font-medium text-slate-800 truncate">{{ bookLabel(item.bookId) }}</div>
                <div class="text-xs text-slate-500">
                  {{ branchesStore.list.find((b) => b.id === item.branchId)?.name || `Филиал ${item.branchId}` }}
                </div>
              </div>
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 shrink-0">
                {{ item.quantity }} шт.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </div>
</template>