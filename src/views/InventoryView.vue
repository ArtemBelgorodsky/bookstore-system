<script setup>
import { ref, computed, onMounted } from 'vue'
import { useInventoryStore } from '@/stores/inventory'
import { useBooksStore } from '@/stores/books'
import { useBranchesStore } from '@/stores/branches'
import { usePermissions } from '@/composables/usePermissions'
import { useAppStore } from '@/stores/app'
import StatCard from '@/components/StatCard.vue'
import { formatQuantity } from '@/utils/format'

const inventoryStore = useInventoryStore()
const booksStore = useBooksStore()
const branchesStore = useBranchesStore()
const appStore = useAppStore()
const permissions = usePermissions()

const searchQuery = ref('')
const selectedBranch = ref('')
const showAddForm = ref(false)
const newItem = ref({ bookId: '', branchId: '', quantity: 0 })

const totalUnits = computed(() =>
  inventoryStore.list.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
)
const skuCount = computed(() => new Set(inventoryStore.list.map((i) => i.bookId)).size)
const lowStockCount = computed(() =>
  inventoryStore.list.filter((item) => Number(item.quantity) <= 10).length
)

const filteredItems = computed(() => {
  let items = inventoryStore.list
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    items = items.filter((item) => {
      const book = booksStore.list.find((b) => b.id === item.bookId)
      return (
        (book?.title || '').toLowerCase().includes(q) ||
        (book?.author || '').toLowerCase().includes(q) ||
        String(item.id).includes(q)
      )
    })
  }
  if (selectedBranch.value) {
    items = items.filter((item) => String(item.branchId) === String(selectedBranch.value))
  }
  return items
})

const getBook = (bookId) => booksStore.list.find((b) => b.id === bookId)

const getBookTitle = (bookId) => {
  const book = getBook(bookId)
  return book?.title || `ID ${bookId}`
}

const getBranchName = (branchId) => {
  const branch = branchesStore.list.find((b) => b.id === branchId)
  return branch?.name || `Филиал ${branchId}`
}

const isLowStock = (item) => Number(item.quantity) <= 10

onMounted(() => {
  Promise.all([inventoryStore.fetchAll(), booksStore.fetchAll(), branchesStore.fetchAll()])
})

const submitAdd = async () => {
  if (!newItem.value.bookId || !newItem.value.branchId) {
    appStore.showNotification('Заполните все поля', 'error')
    return
  }
  try {
    await inventoryStore.create({
      bookId: Number(newItem.value.bookId),
      branchId: Number(newItem.value.branchId),
      quantity: Number(newItem.value.quantity) || 0,
    })
    appStore.showNotification('Остаток добавлен')
    showAddForm.value = false
    newItem.value = { bookId: '', branchId: '', quantity: 0 }
  } catch (e) {
    appStore.showNotification('Ошибка добавления', 'error')
  }
}

const updateQuantity = async (item) => {
  try {
    await inventoryStore.update(item.id, { quantity: item.quantity })
    appStore.showNotification('Остаток обновлен')
  } catch (e) {
    appStore.showNotification('Ошибка обновления', 'error')
  }
}

const removeItem = async (id) => {
  if (!confirm('Удалить позицию складского учёта?')) return
  try {
    await inventoryStore.remove(id)
    appStore.showNotification('Остаток удален')
  } catch (e) {
    appStore.showNotification('Ошибка удаления', 'error')
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatCard icon="📦" label="Позиций на складе" :value="inventoryStore.list.length" accent="indigo" hint="записей в учёте" />
      <StatCard icon="🧮" label="Всего единиц товара" :value="totalUnits" accent="violet" />
      <StatCard icon="⚠️" label="Низкие остатки" :value="lowStockCount" accent="red" hint="10 и менее шт." />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div class="flex flex-wrap items-center gap-3">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Поиск по книге или ID..."
          class="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <select
          v-model="selectedBranch"
          class="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option value="">Все филиалы</option>
          <option v-for="branch in branchesStore.list" :key="branch.id" :value="String(branch.id)">
            {{ branch.name }}
          </option>
        </select>
        <button
          v-if="permissions.can('inventory.create')"
          @click="showAddForm = !showAddForm"
          class="ml-auto px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
        >
          {{ showAddForm ? 'Отмена' : '+ Добавить остаток' }}
        </button>
      </div>

      <div v-if="showAddForm" class="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Книга</label>
          <select
            v-model="newItem.bookId"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Выберите книгу</option>
            <option v-for="book in booksStore.list" :key="book.id" :value="book.id">
              {{ book.title }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Филиал</label>
          <select
            v-model="newItem.branchId"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Выберите филиал</option>
            <option v-for="branch in branchesStore.list" :key="branch.id" :value="branch.id">
              {{ branch.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Количество</label>
          <input
            v-model.number="newItem.quantity"
            type="number"
            min="0"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div class="flex items-end">
          <button
            @click="submitAdd"
            class="w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="min-w-full text-sm text-left">
        <thead class="bg-slate-50 text-slate-500">
          <tr>
            <th class="px-4 py-3 font-medium">ID</th>
            <th class="px-4 py-3 font-medium">Книга</th>
            <th class="px-4 py-3 font-medium">Автор</th>
            <th class="px-4 py-3 font-medium">Филиал</th>
            <th class="px-4 py-3 font-medium">Остаток</th>
            <th class="px-4 py-3 font-medium">Статус</th>
            <th v-if="permissions.can('inventory.update')" class="px-4 py-3 font-medium">Действия</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200">
          <tr v-for="item in filteredItems" :key="item.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 text-slate-500">{{ item.id }}</td>
            <td class="px-4 py-3 text-slate-800 font-medium">{{ getBookTitle(item.bookId) }}</td>
            <td class="px-4 py-3 text-slate-700">{{ getBook(item.bookId)?.author || '-' }}</td>
            <td class="px-4 py-3 text-slate-700">{{ getBranchName(item.branchId) }}</td>
            <td class="px-4 py-3">
              <input
                v-model.number="item.quantity"
                type="number"
                min="0"
                class="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </td>
            <td class="px-4 py-3">
              <span
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                :class="isLowStock(item) ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'"
              >
                {{ isLowStock(item) ? 'Низкий остаток' : 'В наличии' }}
              </span>
            </td>
            <td v-if="permissions.can('inventory.update')" class="px-4 py-3">
              <div class="flex items-center gap-2">
                <button
                  @click="updateQuantity(item)"
                  class="px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  Обновить
                </button>
                <button
                  v-if="permissions.can('inventory.delete')"
                  @click="removeItem(item.id)"
                  class="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                >
                  Удалить
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="filteredItems.length === 0">
            <td colspan="7" class="px-4 py-10 text-center text-sm text-slate-500">Нет данных</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>