import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/components/AppLayout.vue'
import { useAuthStore, ROLES } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { title: 'Вход' },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { title: 'Регистрация' },
    },
    {
      path: '/',
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('@/views/DashboardView.vue'),
          meta: { title: 'Дашборд', requiresRole: [ROLES.ADMIN, ROLES.CASHIER, ROLES.WAREHOUSE] },
        },
        {
          path: 'sklad',
          name: 'inventory',
          component: () => import('@/views/InventoryView.vue'),
          meta: { title: 'Склад', requiresRole: [ROLES.ADMIN, ROLES.WAREHOUSE] },
        },
        {
          path: 'tovary',
          name: 'books',
          component: () => import('@/views/BooksView.vue'),
          meta: { title: 'Товары', requiresRole: [ROLES.ADMIN, ROLES.CASHIER, ROLES.WAREHOUSE] },
        },
        {
          path: 'zakazy',
          name: 'orders',
          component: () => import('@/views/OrdersView.vue'),
          meta: { title: 'Заказы', requiresRole: [ROLES.ADMIN, ROLES.CASHIER] },
        },
        {
          path: 'smeny',
          name: 'shifts',
          component: () => import('@/views/ShiftsView.vue'),
          meta: { title: 'Смены', requiresRole: [ROLES.ADMIN] },
        },
        {
          path: 'filialy',
          name: 'branches',
          component: () => import('@/views/BranchesView.vue'),
          meta: { title: 'Филиалы', requiresRole: [ROLES.ADMIN] },
        },
        {
          path: 'sotrudniki',
          name: 'users',
          component: () => import('@/views/UsersView.vue'),
          meta: { title: 'Сотрудники', requiresRole: [ROLES.ADMIN] },
        },
        {
          path: 'prihod-rashod',
          name: 'transactions',
          component: () => import('@/views/TransactionsView.vue'),
          meta: { title: 'Приход / Расход', requiresRole: [ROLES.ADMIN] },
        },
        {
          path: 'cashier',
          name: 'cashier',
          component: () => import('@/views/CashierView.vue'),
          meta: { title: 'Касса', requiresRole: [ROLES.ADMIN, ROLES.CASHIER] },
        },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  if (to.meta.title) {
    document.title = `${to.meta.title} | BookStore`
  }

  const authStore = useAuthStore()
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: 'login' }
  }
  if ((to.name === 'login' || to.name === 'register') && authStore.isAuthenticated) {
    return { name: 'dashboard' }
  }
  if (to.meta.requiresRole && authStore.role) {
    const allowed = to.meta.requiresRole
    if (!allowed.includes(authStore.role)) {
      return { name: 'dashboard' }
    }
  }
})

export default router
