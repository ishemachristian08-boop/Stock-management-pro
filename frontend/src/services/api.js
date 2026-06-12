import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['x-auth-token'] = token
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }).then((res) => res.data),
  register: (data) => api.post('/auth/register', data).then((res) => res.data),
  getUser: () => api.get('/auth/user').then((res) => res.data),
  logout: () => api.post('/auth/logout').then((res) => res.data),
}

export const productsAPI = {
  getAll: (params) => api.get('/products', { params }).then((res) => res.data),
  getLowStock: () => api.get('/products/low-stock').then((res) => res.data),
  getExpiring: (days) => api.get('/products/expiring', { params: { days } }).then((res) => res.data),
  getExpired: () => api.get('/products/expired').then((res) => res.data),
  create: (data) => api.post('/products', data).then((res) => res.data),
  update: (id, data) => api.put(`/products/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/products/${id}`).then((res) => res.data),
}

export const companiesAPI = {
  getAll: (params) => api.get('/companies', { params }).then((res) => res.data),
  create: (data) => api.post('/companies', data).then((res) => res.data),
  update: (id, data) => api.put(`/companies/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/companies/${id}`).then((res) => res.data),
}

export const categoriesAPI = companiesAPI

export const suppliersAPI = {
  getAll: (params) => api.get('/suppliers', { params }).then((res) => res.data),
  create: (data) => api.post('/suppliers', data).then((res) => res.data),
  update: (id, data) => api.put(`/suppliers/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/suppliers/${id}`).then((res) => res.data),
}

export const warehousesAPI = {
  getAll: (params) => api.get('/warehouses', { params }).then((res) => res.data),
  getOne: (id) => api.get(`/warehouses/${id}`).then((res) => res.data),
  getProducts: (id) => api.get(`/warehouses/${id}/products`).then((res) => res.data),
  create: (data) => api.post('/warehouses', data).then((res) => res.data),
  update: (id, data) => api.put(`/warehouses/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/warehouses/${id}`).then((res) => res.data),
}

export const stockAPI = {
  getStockIn: (params) => api.get('/stock/in', { params }).then((res) => res.data),
  createStockIn: (data) => api.post('/stock/in', data).then((res) => res.data),
  getStockOut: (params) => api.get('/stock/out', { params }).then((res) => res.data),
  createStockOut: (data) => api.post('/stock/out', data).then((res) => res.data),
  getMySales: () => api.get('/stock/out/my-sales').then((res) => res.data),
  getInvoice: (id) => api.get(`/stock/out/invoice/${id}`).then((res) => res.data),
}

export const adjustmentsAPI = {
  getAll: (params) => api.get('/adjustments', { params }).then((res) => res.data),
  getOne: (id) => api.get(`/adjustments/${id}`).then((res) => res.data),
  create: (data) => api.post('/adjustments', data).then((res) => res.data),
}

export const usersAPI = {
  getAll: (params) => api.get('/users', { params }).then((res) => res.data),
  create: (data) => api.post('/users', data).then((res) => res.data),
  update: (id, data) => api.put(`/users/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/users/${id}`).then((res) => res.data),
  resetPassword: (id, password) => api.put(`/users/${id}/reset-password`, { newPassword: password }).then((res) => res.data),
  getMe: () => api.get('/users/me').then((res) => res.data),
  updateMe: (data) => api.put('/users/me', data).then((res) => res.data),
}

export const auditAPI = {
  getLogs: (params) => api.get('/audit/logs', { params }).then((res) => res.data),
  getOne: (id) => api.get(`/audit/logs/${id}`).then((res) => res.data),
  getEntityLogs: (type, id) => api.get(`/audit/entity/${type}/${id}`).then((res) => res.data),
  getStats: (days) => api.get('/audit/stats', { params: { days } }).then((res) => res.data),
}

export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }).then((res) => res.data),
  markAsRead: (id) => api.put(`/notifications/${id}/read`).then((res) => res.data),
  markAllAsRead: () => api.put('/notifications/read-all').then((res) => res.data),
  delete: (id) => api.delete(`/notifications/${id}`).then((res) => res.data),
  deleteAll: () => api.delete('/notifications').then((res) => res.data),
}

export const searchAPI = {
  search: (query, type = 'all') => api.get('/search', { params: { q: query, type } }).then((res) => res.data),
  getSuggestions: (query) => api.get('/search/suggestions', { params: { q: query } }).then((res) => res.data),
}

export const exportAPI = {
  exportProducts: () => {
    window.open(`${API_BASE}/export/products`, '_blank')
  },
  exportSuppliers: () => {
    window.open(`${API_BASE}/export/suppliers`, '_blank')
  },
  exportCategories: () => {
    window.open(`${API_BASE}/export/categories`, '_blank')
  },
  exportInventory: (startDate, endDate) => {
    const params = new URLSearchParams()
    if (startDate) {
      params.append('startDate', startDate)
    }
    if (endDate) {
      params.append('endDate', endDate)
    }
    window.open(`${API_BASE}/export/inventory?${params.toString()}`, '_blank')
  },
  exportSales: (startDate, endDate) => {
    const params = new URLSearchParams()
    if (startDate) {
      params.append('startDate', startDate)
    }
    if (endDate) {
      params.append('endDate', endDate)
    }
    window.open(`${API_BASE}/export/sales?${params.toString()}`, '_blank')
  },
}

export const barcodeAPI = {
  generate: (productId) => api.post('/barcode/generate', { productId }, { responseType: 'blob' }).then((res) => res.data),
  lookup: (barcode) => api.get(`/barcode/${barcode}`).then((res) => res.data),
  bulkGenerate: (productIds) => api.post('/barcode/bulk-generate', { productIds }).then((res) => res.data),
}

export const reportsAPI = {
  getDashboard: (params) => api.get('/reports/dashboard', { params }).then((res) => res.data),
  getSales: (params) => api.get('/reports/sales', { params }).then((res) => res.data),
  getInventory: () => api.get('/reports/inventory').then((res) => res.data),
  getLowStock: () => api.get('/reports/low-stock').then((res) => res.data),
  getExpiry: (params) => api.get('/reports/expiry', { params }).then((res) => res.data),
  downloadPDF: (type, params) => {
    const query = new URLSearchParams(params).toString()
    window.open(`${API_BASE}/reports/pdf/${type}?${query}`, '_blank')
  },
}

export default api
