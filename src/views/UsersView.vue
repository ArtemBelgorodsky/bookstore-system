<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUsersStore } from '@/stores/users'
import { usePermissions } from '@/composables/usePermissions'
import { useAppStore } from '@/stores/app'
import { ROLES, ROLE_LABELS } from '@/stores/auth'
import StatCard from '@/components/StatCard.vue'

const usersStore = useUsersStore()
const appStore = useAppStore()
const permissions = usePermissions()

const searchQuery = ref('')
const showForm = ref(false)
const editingId = ref(null)
const form = ref({ lastName: '', firstName: '', email: '', phone: '', role: ROLES.CASHIER, password: '' })

const roleCount = (role) => usersStore.list.filter((u) => u.role === role).length

const filteredUsers = computed(() => {
  if (!searchQuery.value) return usersStore.list
  const q = searchQuery.value.toLowerCase()
  return usersStore.list.filter(
    (user) =>
      (user.lastName || '').toLowerCase().includes(q) ||
      (user.firstName || '').toLowerCase().includes(q) ||
      (user.email || '').toLowerCase().includes(q)
  )
})

onMounted(() => {
  usersStore.fetchAll()
})

const resetForm = () => {
  form.value = { lastName: '', firstName: '', email: '', phone: '', role: ROLES.CASHIER, password: '' }
  editingId.value = null
}

const startEdit = (user) => {
  editingId.value = user.id
  form.value = {
    lastName: user.lastName || '',
    firstName: user.firstName || '',
    email: user.email || '',
    phone: user.phone || '',
    role: user.role || ROLES.CASHIER,
    password: '',
  }
}

const submit = async () => {
  try {
    const payload = {
      lastName: form.value.lastName,
      firstName: form.value.firstName,
      email: form.value.email,
      phone: form.value.phone,
      role: form.value.role,
    }
    if (form.value.password) {
      payload.password = form.value.password
    }
    if (editingId.value) {
      await usersStore.update(editingId.value, payload)
      appStore.showNotification('Сотрудник обновлен')
    } else {
      payload.password = form.value.password || '123456'
      await usersStore.create(payload)
      appStore.showNotification('Сотрудник добавлен')
    }
    resetForm()
    showForm.value = false
  } catch (e) {
    appStore.showNotification('Ошибка сохранения', 'error')
  }
}

const remove = async (id) => {
  if (!confirm('Удалить сотрудника?')) return
  try {
    await usersStore.remove(id)
    appStore.showNotification('Сотрудник удален')
  } catch (e) {
    appStore.showNotification('Ошибка удаления', 'error')
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard icon="👥" label="Сотрудников" :value="usersStore.list.length" accent="indigo" />
      <StatCard icon="🛡️" label="Администраторов" :value="roleCount(ROLES.ADMIN)" accent="violet" />
      <StatCard icon="💳" label="Кассиров" :value="roleCount(ROLES.CASHIER)" accent="emerald" />
      <StatCard icon="📦" label="Кладовщиков" :value="roleCount(ROLES.WAREHOUSE)" accent="amber" />
    </div>

    <div v-if="permissions.can('users.create')" class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-base font-semibold text-slate-900">{{ editingId ? 'Редактировать сотрудника' : 'Добавить сотрудника' }}</h3>
        <button
          v-if="!showForm && !editingId"
          @click="showForm = true"
          class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
        >
          + Добавить
        </button>
      </div>
      <form v-if="showForm || editingId" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" @submit.prevent="submit">
        <input
          v-model="form.lastName"
          type="text"
          placeholder="Фамилия"
          required
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.firstName"
          type="text"
          placeholder="Имя"
          required
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.email"
          type="email"
          placeholder="Email"
          required
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.phone"
          type="text"
          placeholder="Телефон"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <select
          v-model="form.role"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option v-for="(label, key) in ROLE_LABELS" :key="key" :value="key">{{ label }}</option>
        </select>
        <input
          v-model="form.password"
          type="text"
          :placeholder="editingId ? 'Новый пароль (опционально)' : 'Пароль'"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <div class="flex gap-2 lg:col-span-3">
          <button
            type="submit"
            class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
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
            <th class="px-4 py-3 font-medium">Фамилия</th>
            <th class="px-4 py-3 font-medium">Имя</th>
            <th class="px-4 py-3 font-medium">Роль</th>
            <th class="px-4 py-3 font-medium">Телефон</th>
            <th class="px-4 py-3 font-medium">Email</th>
            <th v-if="permissions.can('users.update')" class="px-4 py-3 font-medium">Действия</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="user in filteredUsers" :key="user.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 text-slate-500">{{ user.id }}</td>
            <td class="px-4 py-3 text-slate-800 font-medium">{{ user.lastName }}</td>
            <td class="px-4 py-3 text-slate-700">{{ user.firstName }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                :class="
                  user.role === 'admin'
                    ? 'bg-violet-50 text-violet-700'
                    : user.role === 'cashier'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                "
              >
                {{ ROLE_LABELS[user.role] || user.role || '-' }}
              </span>
            </td>
            <td class="px-4 py-3 text-slate-700">{{ user.phone || '-' }}</td>
            <td class="px-4 py-3 text-slate-700">{{ user.email || '-' }}</td>
            <td v-if="permissions.can('users.update')" class="px-4 py-3">
              <div class="flex items-center gap-2">
                <button
                  @click="startEdit(user)"
                  class="px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  Изменить
                </button>
                <button
                  v-if="permissions.can('users.delete')"
                  @click="remove(user.id)"
                  class="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                >
                  Удалить
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="filteredUsers.length === 0">
            <td colspan="7" class="px-4 py-6 text-center text-sm text-slate-500">Нет данных</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
