import { useAuthStore, ROLES } from '@/stores/auth'

const PERMISSIONS = {
  [ROLES.ADMIN]: new Set([
    'dashboard',
    'inventory',
    'books',
    'orders',
    'shifts',
    'branches',
    'users',
    'transactions',
    'books.create',
    'books.update',
    'books.delete',
    'branches.create',
    'branches.update',
    'branches.delete',
    'users.create',
    'users.update',
    'users.delete',
    'inventory.create',
    'inventory.update',
    'inventory.delete',
    'orders.create',
    'orders.update',
    'orders.delete',
  ]),
  [ROLES.CASHIER]: new Set([
    'dashboard',
    'books',
    'orders',
    'orders.create',
    'orders.update',
  ]),
  [ROLES.WAREHOUSE]: new Set([
    'dashboard',
    'inventory',
    'books',
    'inventory.create',
    'inventory.update',
    'inventory.delete',
  ]),
}

export function usePermissions() {
  const authStore = useAuthStore()

  const can = (permission) => {
    if (!authStore.isAuthenticated) return false
    const role = authStore.role
    if (!role) return false
    return PERMISSIONS[role]?.has(permission) || false
  }

  const isAdmin = () => can('books.create')
  const isCashier = () => authStore.role === ROLES.CASHIER
  const isWarehouse = () => authStore.role === ROLES.WAREHOUSE

  return {
    can,
    isAdmin,
    isCashier,
    isWarehouse,
    role: authStore.role,
  }
}
