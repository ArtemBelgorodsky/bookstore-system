<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useAppStore()

const form = ref({
  fullName: '',
  email: '',
  password: '',
})

const showPassword = ref(false)

const submit = async () => {
  try {
    await authStore.register(form.value)
    router.push({ name: 'dashboard' })
    appStore.showNotification('Регистрация прошла успешно')
  } catch (e) {
    appStore.showNotification('Ошибка регистрации: ' + (e.response?.data?.message || e.message), 'error')
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-slate-50 to-slate-100 p-4">
    <div class="w-full max-w-sm">
      <div class="bg-white rounded-2xl border border-slate-200 p-8 shadow-lg shadow-slate-200/60">
        <div class="text-center mb-8">
          <div class="h-14 w-14 rounded-2xl bg-indigo-600 mx-auto flex items-center justify-center text-2xl shadow-md shadow-indigo-200 mb-4">
            📖
          </div>
          <h1 class="text-2xl font-bold text-slate-900">Регистрация</h1>
          <p class="text-sm text-slate-500 mt-1">Создание учётной записи сотрудника</p>
        </div>
        <form class="space-y-4" @submit.prevent="submit">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">ФИО</label>
            <input
              v-model="form.fullName"
              type="text"
              required
              class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Вася Пупкин"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              v-model="form.email"
              type="email"
              required
              class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="user@test.com"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Пароль</label>
            <div class="relative">
              <input
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                required
                minlength="6"
                class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="••••••"
              />
              <button
                type="button"
                class="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-700"
                @click="showPassword = !showPassword"
              >
                {{ showPassword ? 'Скрыть' : 'Показать' }}
              </button>
            </div>
          </div>
          <button
            type="submit"
            :disabled="authStore.loading"
            class="w-full flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm shadow-indigo-200"
          >
            {{ authStore.loading ? 'Регистрация...' : 'Зарегистрироваться' }}
          </button>
          <div class="text-center text-sm text-slate-600">
            Уже есть аккаунт?
            <router-link to="/login" class="text-indigo-600 hover:text-indigo-700 font-medium">
              Войти
            </router-link>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>