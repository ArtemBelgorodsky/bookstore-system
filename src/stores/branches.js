import { defineStore } from 'pinia'
import { api, resources } from '@/services/api'

export const useBranchesStore = defineStore('branches', {
  state: () => ({
    list: [],
    current: null,
    loading: false,
    error: null,
  }),
  actions: {
    async fetchAll() {
      this.loading = true
      this.error = null
      try {
        const { data } = await api.get(resources.branches)
        this.list = data
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },
    async fetchOne(id) {
      this.loading = true
      this.error = null
      try {
        const { data } = await api.get(`${resources.branches}/${id}`)
        this.current = data
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },
    async create(payload) {
      this.loading = true
      this.error = null
      try {
        const { data } = await api.post(resources.branches, payload)
        this.list.push(data)
        return data
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.loading = false
      }
    },
    async update(id, payload) {
      this.loading = true
      this.error = null
      try {
        const { data } = await api.patch(`${resources.branches}/${id}`, payload)
        const idx = this.list.findIndex((item) => item.id === id)
        if (idx !== -1) this.list[idx] = data
        if (this.current && this.current.id === id) this.current = data
        return data
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.loading = false
      }
    },
    async remove(id) {
      this.loading = true
      this.error = null
      try {
        await api.delete(`${resources.branches}/${id}`)
        this.list = this.list.filter((item) => item.id !== id)
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.loading = false
      }
    },
  },
})
