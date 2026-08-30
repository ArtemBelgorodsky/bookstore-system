<script setup>
import { onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const authStore = useAuthStore()
const appStore = useAppStore()

const toast = computed(() => appStore.notification)

onMounted(async () => {
  await authStore.init()
})
</script>

<template>
  <RouterView />
  <div
    v-if="toast"
    class="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white animate-toast-in"
    :class="toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'"
  >
    {{ toast.message }}
  </div>
</template>