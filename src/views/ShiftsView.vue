<script setup>
import { ref, computed, onMounted } from 'vue'
import { useShiftsStore } from '@/stores/shifts'
import { useUsersStore } from '@/stores/users'
import { useBranchesStore } from '@/stores/branches'
import { useOrdersStore } from '@/stores/orders'
import { useAppStore } from '@/stores/app'
import StatCard from '@/components/StatCard.vue'
import { formatCurrency, formatDateTime } from '@/utils/format'

const shiftsStore = useShiftsStore()
const usersStore = useUsersStore()
const branchesStore = useBranchesStore()
const ordersStore = useOrdersStore()
const appStore = useAppStore()

const filterStatus = ref('')

const filteredShifts = computed(() => {
  if (!filterStatus.value) return shiftsStore.list
  return shiftsStore.list.filter((shift) => shift.status === filterStatus.value)
})

const openCount = computed(() => shiftsStore.list.filter((s) => s.status === 'open').length)
const closedCount = computed(() => shiftsStore.list.filter((s) => s.status === 'closed').length)
const totalRevenue = computed(() =>
  shiftsStore.list.reduce((sum, s) => sum + (Number(s.revenue) || 0), 0)
)

const getUserName = (userId) => {
  const user = usersStore.list.find((u) => u.id === userId)
  return user ? `${user.lastName} ${user.firstName}` : `ID ${userId}`
}

const getBranchName = (branchId) => {
  const branch = branchesStore.list.find((b) => b.id === branchId)
  return branch?.name || `ID ${branchId}`
}

const branchRevenue = (shift) => {
  if (!shift.branchId) return 0
  return ordersStore.list
    .filter((o) => o.branchId === shift.branchId && o.status !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0)
}

const branchOrdersCount = (shift) => {
  if (!shift.branchId) return 0
  return ordersStore.list.filter((o) => o.branchId === shift.branchId && o.status !== 'cancelled').length
}

const closeShift = async (shift) => {
  if (!confirm(`Закрыть смену #${shift.id}?`)) return
  try {
    await shiftsStore.update(shift.id, {
      status: 'closed',
      closedAt: new Date().toISOString(),
      revenue: branchRevenue(shift),
      ordersCount: branchOrdersCount(shift),
    })
    appStore.showNotification('Смена закрыта')
  } catch (e) {
    appStore.showNotification('Ошибка закрытия смены', 'error')
  }
}

onMounted(() => {
  Promise.all([shiftsStore.fetchAll(), usersStore.fetchAll(), branchesStore.fetchAll(), ordersStore.fetchAll()])
})
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatCard icon="🕒" label="Всего смен" :value="shiftsStore.list.length" accent="indigo" />
      <StatCard icon="✅" label="Открытые смены" :value="openCount" accent="emerald" hint="идут сейчас" />
      <StatCard icon="💰" label="Выручка по сменам" :value="formatCurrency(totalRevenue)" accent="violet" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <select
        v-model="filterStatus"
        class="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
      >
        <option value="">Все статусы</option>
        <option value="open">Открыта</option>
        <option value="closed">Закрыта</option>
      </select>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="min-w-full text-sm text-left">
        <thead class="bg-slate-50 text-slate-500">
          <tr>
            <th class="px-4 py-3 font-medium">ID</th>
            <th class="px-4 py-3 font-medium">Сотрудник</th>
            <th class="px-4 py-3 font-medium">Филиал</th>
            <th class="px-4 py-3 font-medium">Открытие</th>
            <th class="px-4 py-3 font-medium">Закрытие</th>
            <th class="px-4 py-3 font-medium">Статус</th>
            <th class="px-4 py-3 font-medium">Выручка</th>
            <th class="px-4 py-3 font-medium">Заказов</th>
            <th class="px-4 py-3 font-medium">Действия</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="shift in filteredShifts" :key="shift.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 text-slate-500">{{ shift.id }}</td>
            <td class="px-4 py-3 text-slate-800">{{ getUserName(shift.userId) }}</td>
            <td class="px-4 py-3 text-slate-700">{{ getBranchName(shift.branchId) }}</td>
            <td class="px-4 py-3 text-slate-700">{{ formatDateTime(shift.openedAt) }}</td>
            <td class="px-4 py-3 text-slate-700">{{ shift.closedAt ? formatDateTime(shift.closedAt) : '—' }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                :class="shift.status === 'open' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
              >
                {{ shift.status === 'open' ? 'Открыта' : 'Закрыта' }}
              </span>
            </td>
            <td class="px-4 py-3 font-semibold text-slate-900">{{ formatCurrency(shift.revenue) }}</td>
            <td class="px-4 py-3 text-slate-700">{{ shift.ordersCount }}</td>
            <td class="px-4 py-3">
              <button
                v-if="shift.status === 'open'"
                @click="closeShift(shift)"
                class="px-3 py-1 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
              >
                Закрыть смену
              </button>
            </td>
          </tr>
          <tr v-if="filteredShifts.length === 0">
            <td colspan="9" class="px-4 py-10 text-center text-sm text-slate-500">Нет данных</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>