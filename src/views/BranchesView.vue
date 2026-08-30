<script setup>
import { ref, computed, onMounted } from 'vue'
import { useBranchesStore } from '@/stores/branches'
import { useInventoryStore } from '@/stores/inventory'
import { usePermissions } from '@/composables/usePermissions'
import { useAppStore } from '@/stores/app'
import StatCard from '@/components/StatCard.vue'

const branchesStore = useBranchesStore()
const inventoryStore = useInventoryStore()
const appStore = useAppStore()
const permissions = usePermissions()

const searchQuery = ref('')
const showForm = ref(false)
const editingId = ref(null)
const form = ref({ name: '', address: '', phone: '', schedule: '' })

const totalUnits = computed(() =>
  inventoryStore.list.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
)

const branchStock = (branchId) =>
  inventoryStore.list
    .filter((i) => i.branchId === branchId)
    .reduce((sum, i) => sum + (Number(i.quantity) || 0), 0)

const filteredBranches = computed(() => {
  if (!searchQuery.value) return branchesStore.list
  const q = searchQuery.value.toLowerCase()
  return branchesStore.list.filter(
    (branch) =>
      (branch.name || '').toLowerCase().includes(q) ||
      (branch.address || '').toLowerCase().includes(q)
  )
})

onMounted(() => {
  Promise.all([branchesStore.fetchAll(), inventoryStore.fetchAll()])
})

const resetForm = () => {
  form.value = { name: '', address: '', phone: '', schedule: '' }
  editingId.value = null
}

const startEdit = (branch) => {
  editingId.value = branch.id
  form.value = {
    name: branch.name || '',
    address: branch.address || '',
    phone: branch.phone || '',
    schedule: branch.schedule || '',
  }
}

const submit = async () => {
  try {
    const payload = {
      name: form.value.name,
      address: form.value.address,
      phone: form.value.phone,
      schedule: form.value.schedule,
    }
    if (editingId.value) {
      await branchesStore.update(editingId.value, payload)
      appStore.showNotification('Филиал обновлен')
    } else {
      await branchesStore.create(payload)
      appStore.showNotification('Филиал добавлен')
    }
    resetForm()
    showForm.value = false
  } catch (e) {
    appStore.showNotification('Ошибка сохранения', 'error')
  }
}

const remove = async (id) => {
  if (!confirm('Удалить филиал?')) return
  try {
    await branchesStore.remove(id)
    appStore.showNotification('Филиал удален')
  } catch (e) {
    appStore.showNotification('Ошибка удаления', 'error')
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatCard icon="🏪" label="Филиалов" :value="branchesStore.list.length" accent="indigo" />
      <StatCard icon="📦" label="Единиц товара" :value="`${totalUnits} шт.`" accent="violet" />
      <StatCard icon="📍" label="Городов / адресов" :value="new Set(branchesStore.list.map((b) => b.address).filter(Boolean)).size" accent="amber" />
    </div>

    <div v-if="permissions.can('branches.create')" class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-base font-semibold text-slate-900">{{ editingId ? 'Редактировать филиал' : 'Добавить филиал' }}</h3>
        <button
          v-if="!showForm && !editingId"
          @click="showForm = true"
          class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
        >
          + Добавить
        </button>
      </div>
      <form v-if="showForm || editingId" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4" @submit.prevent="submit">
        <input
          v-model="form.name"
          type="text"
          placeholder="Название"
          required
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.address"
          type="text"
          placeholder="Адрес"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.phone"
          type="text"
          placeholder="Телефон"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.schedule"
          type="text"
          placeholder="График"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <div class="flex gap-2">
          <button
            type="submit"
            class="flex-1 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
          >
            {{ editingId ? 'Сохранить' : 'Добавить' }}
          </button>
          <button
            type="button"
            @click="resetForm(); showForm = false"
            class="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="min-w-full text-sm text-left">
        <thead class="bg-slate-50 text-slate-500">
          <tr>
            <th class="px-4 py-3 font-medium">ID</th>
            <th class="px-4 py-3 font-medium">Название</th>
            <th class="px-4 py-3 font-medium">Адрес</th>
            <th class="px-4 py-3 font-medium">Телефон</th>
            <th class="px-4 py-3 font-medium">График</th>
            <th class="px-4 py-3 font-medium">Товара на складе</th>
            <th v-if="permissions.can('branches.update')" class="px-4 py-3 font-medium">Действия</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="branch in filteredBranches" :key="branch.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 text-slate-500">{{ branch.id }}</td>
            <td class="px-4 py-3 text-slate-800 font-medium">{{ branch.name }}</td>
            <td class="px-4 py-3 text-slate-700">{{ branch.address || '-' }}</td>
            <td class="px-4 py-3 text-slate-700">{{ branch.phone || '-' }}</td>
            <td class="px-4 py-3 text-slate-700">{{ branch.schedule || '-' }}</td>
            <td class="px-4 py-3">
              <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                {{ branchStock(branch.id) }} шт.
              </span>
            </td>
            <td v-if="permissions.can('branches.update')" class="px-4 py-3">
              <div class="flex items-center gap-2">
                <button
                  @click="startEdit(branch)"
                  class="px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  Изменить
                </button>
                <button
                  v-if="permissions.can('branches.delete')"
                  @click="remove(branch.id)"
                  class="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                >
                  Удалить
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="filteredBranches.length === 0">
            <td colspan="7" class="px-4 py-10 text-center text-sm text-slate-500">Нет данных</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>