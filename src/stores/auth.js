import { defineStore } from 'pinia'
import { api, authApi } from '@/services/api'

export const ROLES = {
  ADMIN: 'admin',
  CASHIER: 'cashier',
  WAREHOUSE: 'warehouse',
}

export const SERVER_ROLES = {
  'Администратор': ROLES.ADMIN,
  'Кассир': ROLES.CASHIER,
  'Кладовщик': ROLES.WAREHOUSE,
}

export const normalizeRole = (role) => SERVER_ROLES[role] || role || null

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Администратор',
  [ROLES.CASHIER]: 'Кассир',
  [ROLES.WAREHOUSE]: 'Кладовщик',
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token') || null,
    loading: false,
    error: null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
    role: (state) => normalizeRole(state.user?.role),
  },
  actions: {
    setToken(token) {
      this.token = token
      if (token) {
        localStorage.setItem('token', token)
        api.defaults.headers.common.Authorization = `Bearer ${token}`
      } else {
        localStorage.removeItem('token')
        delete api.defaults.headers.common.Authorization
      }
    },
    setUser(user) {
      if (user?.role) {
        user = { ...user, role: normalizeRole(user.role) }
      }
      this.user = user
    },
    async register(payload) {
      this.loading = true
      this.error = null
      try {
        const { data } = await authApi.post('/register', payload)
        const user = { ...(data.data || {}) }
        if (!normalizeRole(user.role)) {
          user.role = ROLES.CASHIER
        }
        this.setToken(data.token)
        this.setUser(user)
        return data
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.loading = false
      }
    },
    async login(payload) {
      this.loading = true
      this.error = null
      try {
        const { data } = await authApi.post('/auth', payload)
        this.setToken(data.token)
        this.setUser(data.data)
        return data
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.loading = false
      }
    },
    async fetchMe() {
      this.loading = true
      this.error = null
      try {
        const { data } = await api.get('/auth_me')
        this.setUser(data)
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },
    async init() {
      if (!this.token) return
      try {
        await this.fetchMe()
      } catch (e) {
        this.logout()
      }
    },
    logout() {
      this.setToken(null)
      this.setUser(null)
    },
  },
})
