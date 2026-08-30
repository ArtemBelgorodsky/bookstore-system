<script setup>
import { ref, computed, onMounted } from 'vue'
import { useTransactionsStore } from '@/stores/transactions'
import { useBranchesStore } from '@/stores/branches'
import { useUsersStore } from '@/stores/users'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import StatCard from '@/components/StatCard.vue'
import { formatCurrency, formatDateTime } from '@/utils/format'

const transactionsStore = useTransactionsStore()
const branchesStore = useBranchesStore()
const usersStore = useUsersStore()
const authStore = useAuthStore()
const appStore = useAppStore()

const filterType = ref('')
const showForm = ref(false)
const form = ref({ type: 'income', amount: '', description: '', branchId: '' })

const filteredTransactions = computed(() => {
  if (!filterType.value) return transactionsStore.list
  return transactionsStore.list.filter((t) => t.type === filterType.value)
})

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
const net = computed(() => totalIncome.value - totalExpense.value)

const getUserName = (userId) => {
  const user = usersStore.list.find((u) => u.id === userId)
  return user ? `${user.lastName} ${user.firstName}` : `ID ${userId}`
}

const getBranchName = (branchId) => {
  const branch = branchesStore.list.find((b) => b.id === branchId)
  return branch?.name || `ID ${branchId}`
}

const submit = async () => {
  const amount = Number(form.value.amount)
  if (!amount || amount <= 0) {
    appStore.showNotification('Укажите корректную сумму', 'error')
    return
  }
  try {
    await transactionsStore.create({
      type: form.value.type,
      amount,
      description: form.value.description || 'Операция без описания',
      userId: authStore.user?.id,
      branchId: Number(form.value.branchId) || undefined,
    })
    appStore.showNotification('Операция добавлена')
    showForm.value = false
    form.value = { type: 'income', amount: '', description: '', branchId: '' }
  } catch (e) {
    appStore.showNotification('Ошибка сохранения', 'error')
  }
}

onMounted(() => {
  Promise.all([transactionsStore.fetchAll(), usersStore.fetchAll(), branchesStore.fetchAll()])
})
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatCard icon="⬆️" label="Приход" :value="formatCurrency(totalIncome)" accent="emerald" />
      <StatCard icon="⬇️" label="Расход" :value="formatCurrency(totalExpense)" accent="red" />
      <StatCard icon="⚖️" label="Итого" :value="formatCurrency(net)" accent="indigo" />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div class="flex flex-wrap items-center gap-3">
        <select
          v-model="filterType"
          class="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option value="">Все операции</option>
          <option value="income">Приход</option>
          <option value="expense">Расход</option>
        </select>
        <button
          @click="showForm = !showForm"
          class="ml-auto px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
        >
          {{ showForm ? 'Отмена' : '+ Новая операция' }}
        </button>
      </div>

      <div v-if="showForm" class="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Тип</label>
          <select
            v-model="form.type"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="income">Приход</option>
            <option value="expense">Расход</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Сумма</label>
          <input
            v-model.number="form.amount"
            type="number"
            min="0"
            step="10"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Филиал</label>
          <select
            v-model="form.branchId"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Не выбран</option>
            <option v-for="branch in branchesStore.list" :key="branch.id" :value="branch.id">
              {{ branch.name }}
            </option>
          </select>
        </div>
        <div class="lg:col-span-2">
          <label class="block text-sm font-medium text-slate-700 mb-1">Описание</label>
          <input
            v-model="form.description"
            type="text"
            placeholder="Например: поступление партии книг"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div class="flex items-end lg:col-span-5">
          <button
            @click="submit"
            class="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
          >
            Сохранить операцию
          </button>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="min-w-full text-sm text-left">
        <thead class="bg-slate-50 text-slate-500">
          <tr>
            <th class="px-4 py-3 font-medium">ID</th>
            <th class="px-4 py-3 font-medium">Тип</th>
            <th class="px-4 py-3 font-medium">Сумма</th>
            <th class="px-4 py-3 font-medium">Описание</th>
            <th class="px-4 py-3 font-medium">Сотрудник</th>
            <th class="px-4 py-3 font-medium">Филиал</th>
            <th class="px-4 py-3 font-medium">Дата</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="transaction in filteredTransactions" :key="transaction.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 text-slate-500">{{ transaction.id }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                :class="transaction.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'"
              >
                {{ transaction.type === 'income' ? 'Приход' : 'Расход' }}
              </span>
            </td>
            <td class="px-4 py-3 font-semibold" :class="transaction.type === 'income' ? 'text-emerald-700' : 'text-red-700'">
              {{ transaction.type === 'income' ? '+' : '−' }}{{ formatCurrency(transaction.amount) }}
            </td>
            <td class="px-4 py-3 text-slate-700">{{ transaction.description || '—' }}</td>
            <td class="px-4 py-3 text-slate-700">{{ getUserName(transaction.userId) }}</td>
            <td class="px-4 py-3 text-slate-700">{{ getBranchName(transaction.branchId) }}</td>
            <td class="px-4 py-3 text-slate-500">{{ formatDateTime(transaction.createdAt) }}</td>
          </tr>
          <tr v-if="filteredTransactions.length === 0">
            <td colspan="7" class="px-4 py-10 text-center text-sm text-slate-500">Нет данных</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>