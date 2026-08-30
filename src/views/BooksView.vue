<script setup>
import { ref, computed, onMounted } from 'vue'
import { useBooksStore } from '@/stores/books'
import { useInventoryStore } from '@/stores/inventory'
import { usePermissions } from '@/composables/usePermissions'
import { useAppStore } from '@/stores/app'
import StatCard from '@/components/StatCard.vue'
import { formatCurrency } from '@/utils/format'

const booksStore = useBooksStore()
const inventoryStore = useInventoryStore()
const appStore = useAppStore()
const permissions = usePermissions()

const searchQuery = ref('')
const showForm = ref(false)
const editingId = ref(null)
const form = ref({ title: '', author: '', price: '', genre: '' })

const totalStock = computed(() =>
  inventoryStore.list.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
)

const avgPrice = computed(() => {
  if (booksStore.list.length === 0) return 0
  const sum = booksStore.list.reduce((acc, b) => acc + (Number(b.price) || 0), 0)
  return Math.round(sum / booksStore.list.length)
})

const genreCount = computed(() => new Set(booksStore.list.map((b) => b.genre).filter(Boolean)).size)

const stockOf = (bookId) =>
  inventoryStore.list
    .filter((i) => i.bookId === bookId)
    .reduce((sum, i) => sum + (Number(i.quantity) || 0), 0)

const filteredBooks = computed(() => {
  if (!searchQuery.value) return booksStore.list
  const q = searchQuery.value.toLowerCase()
  return booksStore.list.filter(
    (book) =>
      (book.title || '').toLowerCase().includes(q) ||
      (book.author || '').toLowerCase().includes(q) ||
      (book.genre || '').toLowerCase().includes(q)
  )
})

onMounted(() => {
  Promise.all([booksStore.fetchAll(), inventoryStore.fetchAll()])
})

const resetForm = () => {
  form.value = { title: '', author: '', price: '', genre: '' }
  editingId.value = null
}

const startEdit = (book) => {
  editingId.value = book.id
  form.value = {
    title: book.title || '',
    author: book.author || '',
    price: book.price || '',
    genre: book.genre || '',
  }
}

const submit = async () => {
  try {
    const payload = {
      title: form.value.title,
      author: form.value.author,
      price: Number(form.value.price) || 0,
      genre: form.value.genre,
    }
    if (editingId.value) {
      await booksStore.update(editingId.value, payload)
      appStore.showNotification('Книга обновлена')
    } else {
      await booksStore.create(payload)
      appStore.showNotification('Книга добавлена')
    }
    resetForm()
    showForm.value = false
  } catch (e) {
    appStore.showNotification('Ошибка сохранения', 'error')
  }
}

const remove = async (id) => {
  if (!confirm('Удалить книгу?')) return
  try {
    await booksStore.remove(id)
    appStore.showNotification('Книга удалена')
  } catch (e) {
    appStore.showNotification('Ошибка удаления', 'error')
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard icon="📚" label="Всего товаров" :value="booksStore.list.length" accent="indigo" />
      <StatCard icon="🧮" label="Всего на складе" :value="`${totalStock} шт.`" accent="violet" />
      <StatCard icon="🏷️" label="Средняя цена" :value="formatCurrency(avgPrice)" accent="emerald" />
      <StatCard icon="🗂️" label="Жанров" :value="genreCount" accent="amber" />
    </div>

    <div v-if="permissions.can('books.create')" class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-base font-semibold text-slate-900">{{ editingId ? 'Редактировать книгу' : 'Добавить книгу' }}</h3>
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
          v-model="form.title"
          type="text"
          placeholder="Название"
          required
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.author"
          type="text"
          placeholder="Автор"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.price"
          type="number"
          placeholder="Цена"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <input
          v-model="form.genre"
          type="text"
          placeholder="Жанр"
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
            <th class="px-4 py-3 font-medium">Автор</th>
            <th class="px-4 py-3 font-medium">Жанр</th>
            <th class="px-4 py-3 font-medium">Цена</th>
            <th class="px-4 py-3 font-medium">На складе</th>
            <th v-if="permissions.can('books.update')" class="px-4 py-3 font-medium">Действия</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="book in filteredBooks" :key="book.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 text-slate-500">{{ book.id }}</td>
            <td class="px-4 py-3 text-slate-800 font-medium">{{ book.title }}</td>
            <td class="px-4 py-3 text-slate-700">{{ book.author || '-' }}</td>
            <td class="px-4 py-3">
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                {{ book.genre || '—' }}
              </span>
            </td>
            <td class="px-4 py-3 text-slate-900 font-medium">{{ book.price ? formatCurrency(book.price) : '-' }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                :class="stockOf(book.id) > 10 ? 'bg-emerald-50 text-emerald-700' : stockOf(book.id) > 0 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'"
              >
                {{ stockOf(book.id) }} шт.
              </span>
            </td>
            <td v-if="permissions.can('books.update')" class="px-4 py-3">
              <div class="flex items-center gap-2">
                <button
                  @click="startEdit(book)"
                  class="px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  Изменить
                </button>
                <button
                  v-if="permissions.can('books.delete')"
                  @click="remove(book.id)"
                  class="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                >
                  Удалить
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="filteredBooks.length === 0">
            <td colspan="7" class="px-4 py-10 text-center text-sm text-slate-500">Нет данных</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
