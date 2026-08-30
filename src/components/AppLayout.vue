<script setup>
import { ref, computed, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useAuthStore, ROLE_LABELS } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const authStore = useAuthStore()

const navGroups = [
  {
    label: 'Аналитика',
    items: [
      { name: 'dashboard', label: 'Дашборд', icon: '📊', roles: ['admin', 'cashier', 'warehouse'] },
    ],
  },
  {
    label: 'Продажи',
    items: [
      { name: 'cashier', label: 'Касса', icon: '💳', roles: ['admin', 'cashier'] },
      { name: 'orders', label: 'Заказы', icon: '🧾', roles: ['admin', 'cashier'] },
    ],
  },
  {
    label: 'Склад и товары',
    items: [
      { name: 'inventory', label: 'Склад', icon: '📦', roles: ['admin', 'warehouse'] },
      { name: 'books', label: 'Товары', icon: '📚', roles: ['admin', 'cashier', 'warehouse'] },
    ],
  },
  {
    label: 'Управление',
    items: [
      { name: 'shifts', label: 'Смены', icon: '🕒', roles: ['admin'] },
      { name: 'branches', label: 'Филиалы', icon: '🏪', roles: ['admin'] },
      { name: 'users', label: 'Сотрудники', icon: '👥', roles: ['admin'] },
      { name: 'transactions', label: 'Приход / Расход', icon: '💰', roles: ['admin'] },
    ],
  },
]

const role = computed(() => authStore.role)

const visibleGroups = computed(() =>
  navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(role.value)),
    }))
    .filter((group) => group.items.length > 0)
)

const isActive = (name) => route.name === name

const userFullName = computed(() => {
  const u = authStore.user
  if (!u) return ''
  if (u.fullName) return u.fullName
  if (u.lastName || u.firstName) return `${u.lastName || ''} ${u.firstName || ''}`.trim()
  return u.email || ''
})

const userInitial = computed(() => {
  const name = userFullName.value
  if (!name) return 'А'
  const letters = name.match(/[А-ЯЁA-Z]/g)
  return letters ? letters.slice(0, 2).join('') : name[0]?.toUpperCase() || 'А'
})

const roleLabel = computed(() => (role.value ? ROLE_LABELS[role.value] || role.value : ''))

watch(
  () => route.meta.title,
  (title) => {
    if (title) appStore.setActivePage(title)
  },
  { immediate: true }
)

const doLogout = () => {
  authStore.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen bg-slate-100 flex">
    <aside
      class="bg-slate-900 w-64 flex-shrink-0 flex flex-col transition-all duration-200 overflow-hidden"
      :class="appStore.sidebarOpen ? '' : 'w-[88px]'"
    >
      <div class="h-16 flex items-center gap-3 px-4 border-b border-slate-800 shrink-0">
        <span class="text-2xl">📖</span>
        <div v-if="appStore.sidebarOpen" class="min-w-0">
          <div class="font-semibold text-white text-base leading-tight">BookStore</div>
          <div class="text-[11px] text-slate-400 truncate">Складской учёт</div>
        </div>
      </div>

      <nav class="flex-1 py-3 px-3 space-y-4 overflow-y-auto">
        <div v-for="group in visibleGroups" :key="group.label">
          <div v-if="appStore.sidebarOpen" class="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {{ group.label }}
          </div>
          <div class="space-y-1">
            <router-link
              v-for="item in group.items"
              :key="item.name"
              :to="{ name: item.name }"
              class="flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors"
              :class="
                isActive(item.name)
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              "
            >
              <span class="text-lg w-6 text-center shrink-0">{{ item.icon }}</span>
              <span v-if="appStore.sidebarOpen" class="truncate">{{ item.label }}</span>
            </router-link>
          </div>
        </div>
      </nav>

      <div class="p-3 border-t border-slate-800 space-y-2 shrink-0">
        <div v-if="authStore.user && appStore.sidebarOpen" class="flex items-center gap-3 px-2 py-2">
          <div class="h-9 w-9 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold text-xs shrink-0">
            {{ userInitial }}
          </div>
          <div class="min-w-0">
            <div class="text-sm font-medium text-white truncate">{{ userFullName }}</div>
            <div class="text-[11px] text-slate-400">{{ roleLabel }}</div>
          </div>
        </div>
        <div class="flex gap-2">
          <button
            class="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg transition-colors"
            @click="appStore.toggleSidebar()"
          >
            <span>{{ appStore.sidebarOpen ? '◀' : '▶' }}</span>
            <span v-if="appStore.sidebarOpen">Свернуть</span>
          </button>
          <button
            class="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-red-600 hover:text-white rounded-lg transition-colors"
            @click="doLogout"
            :title="'Выйти'"
          >
            <span>⏻</span>
            <span v-if="appStore.sidebarOpen">Выйти</span>
          </button>
        </div>
      </div>
    </aside>

    <div class="flex-1 flex flex-col min-w-0">
      <header class="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
        <div class="flex items-center gap-3">
          <h1 class="text-lg font-semibold text-slate-900">{{ appStore.activePage }}</h1>
        </div>
        <div class="flex items-center gap-4">
          <div class="hidden md:flex items-center gap-2 text-xs font-medium h-7 px-3 rounded-full bg-slate-100 text-slate-600" v-if="roleLabel">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            {{ roleLabel }}
          </div>
          <div class="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-xs">
            {{ userInitial }}
          </div>
          <div class="hidden sm:block text-sm text-slate-700 max-w-[220px] truncate">{{ userFullName }}</div>
        </div>
      </header>

      <main class="flex-1 overflow-auto p-6">
        <RouterView />
      </main>
    </div>
  </div>
</template>