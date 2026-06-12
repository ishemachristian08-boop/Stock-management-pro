import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, Edit, Trash2, X, Download, Filter, Barcode, AlertTriangle } from 'lucide-react'
import { productsAPI, categoriesAPI, warehousesAPI, exportAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Products() {
  const { hasRole } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState({
    category: '',
    warehouse: '',
    stockStatus: '',
    status: ''
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  })
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    warehouse: '',
    supplier: '',
    quantity: '',
    minStockLevel: 10,
    costPrice: '',
    sellingPrice: '',
    mfgDate: '',
    expDate: '',
    status: 'active',
    description: '',
    tags: ''
  })

  const canEdit = hasRole(['admin', 'manager'])
  const canDelete = hasRole(['admin', 'manager'])

  useEffect(() => {
    fetchProducts()
    fetchCategories()
    fetchWarehouses()
  }, [filters, pagination.page])

  const fetchProducts = async () => {
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, v]) => v !== '')
        )
      }
      const res = await productsAPI.getAll(params)
      setProducts(res.data)
      setPagination(prev => ({
        ...prev,
        ...res.pagination
      }))
    } catch (error) {
      toast.error('Failed to fetch products')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const res = await categoriesAPI.getAll({ limit: 100 })
      setCategories(res.data)
    } catch (error) {
      console.error('Failed to fetch categories')
    }
  }

  const fetchWarehouses = async () => {
    try {
      const res = await warehousesAPI.getAll()
      setWarehouses(res.data)
    } catch (error) {
      console.error('Failed to fetch warehouses')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const submitData = {
        ...formData,
        quantity: parseInt(formData.quantity) || 0,
        costPrice: parseFloat(formData.costPrice) || 0,
        sellingPrice: parseFloat(formData.sellingPrice) || 0,
        minStockLevel: parseInt(formData.minStockLevel) || 10,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : []
      }

      if (editingProduct) {
        await productsAPI.update(editingProduct._id, submitData)
        toast.success('Product updated successfully')
      } else {
        await productsAPI.create(submitData)
        toast.success('Product created successfully')
      }
      setShowModal(false)
      setEditingProduct(null)
      resetForm()
      fetchProducts()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleEdit = (product) => {
    setEditingProduct(product)
    setFormData({
      name: product.name,
      sku: product.sku || '',
      category: product.category?._id || '',
      warehouse: product.warehouse?._id || '',
      supplier: product.supplier?._id || '',
      quantity: product.quantity,
      minStockLevel: product.minStockLevel || 10,
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      mfgDate: product.mfgDate?.split('T')[0] || '',
      expDate: product.expDate?.split('T')[0] || '',
      status: product.status || 'active',
      description: product.description || '',
      tags: product.tags?.join(', ') || ''
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this product?')) return
    try {
      await productsAPI.delete(id)
      toast.success('Product deleted successfully')
      fetchProducts()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  const handleExport = () => {
    exportAPI.exportProducts()
    toast.success('Export started')
  }

  const resetForm = () => {
    setFormData({
      name: '',
      sku: '',
      category: '',
      warehouse: '',
      supplier: '',
      quantity: '',
      minStockLevel: 10,
      costPrice: '',
      sellingPrice: '',
      mfgDate: '',
      expDate: '',
      status: 'active',
      description: '',
      tags: ''
    })
  }

  const getStockStatusBadge = (product) => {
    if (product.quantity === 0) return { text: 'Out of Stock', class: 'badge-danger' }
    if (product.quantity <= product.minStockLevel) return { text: 'Low Stock', class: 'badge-warning' }
    return { text: 'In Stock', class: 'badge-success' }
  }

  const getExpiryBadge = (product) => {
    if (!product.expDate) return null
    const days = Math.ceil((new Date(product.expDate) - new Date()) / (1000 * 60 * 60 * 24))
    if (days < 0) return { text: 'Expired', class: 'badge-danger' }
    if (days <= 7) return { text: `${days}d left`, class: 'badge-danger' }
    if (days <= 30) return { text: `${days}d left`, class: 'badge-warning' }
    return null
  }

  const filteredProducts = useMemo(() => {
    return products.filter(p =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [products, searchTerm])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Products</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your product inventory</p>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <button
              onClick={handleExport}
              className="btn btn-secondary"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </button>
          )}
          {canEdit && (
            <button
              onClick={() => {
                setEditingProduct(null)
                resetForm()
                setShowModal(true)
              }}
              className="btn btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <h3 className="font-medium text-gray-900 dark:text-white">Filters</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
            className="input"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
          <select
            value={filters.warehouse}
            onChange={(e) => setFilters({ ...filters, warehouse: e.target.value, page: 1 })}
            className="input"
          >
            <option value="">All Warehouses</option>
            {warehouses.map(w => (
              <option key={w._id} value={w._id}>{w.name}</option>
            ))}
          </select>
          <select
            value={filters.stockStatus}
            onChange={(e) => setFilters({ ...filters, stockStatus: e.target.value, page: 1 })}
            className="input"
          >
            <option value="">All Stock Status</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="input"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="discontinued">Discontinued</option>
          </select>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name or SKU..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input pl-10"
        />
      </div>

      {/* Products Table */}
      <div className="card overflow-hidden p-0">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">No products found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Warehouse</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Expiry</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const stockStatus = getStockStatusBadge(product)
                  const expiryBadge = getExpiryBadge(product)
                  return (
                    <tr key={product._id}>
                      <td>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{product.name}</p>
                          {product.description && (
                            <p className="text-xs text-gray-500 truncate max-w-xs">{product.description}</p>
                          )}
                        </div>
                      </td>
                      <td className="font-mono text-sm">{product.sku || 'N/A'}</td>
                      <td>{product.category?.name || 'N/A'}</td>
                      <td>{product.warehouse?.name || 'N/A'}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className={product.quantity === 0 ? 'text-red-600 font-semibold' : ''}>
                            {product.quantity}
                          </span>
                          {product.quantity <= product.minStockLevel && product.quantity > 0 && (
                            <AlertTriangle className="w-4 h-4 text-yellow-500" />
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="text-sm">
                          <p>${product.costPrice?.toFixed(2)}</p>
                          <p className="text-gray-500">${product.sellingPrice?.toFixed(2)}</p>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${stockStatus.class}`}>
                          {stockStatus.text}
                        </span>
                      </td>
                      <td>
                        {product.expDate ? (
                          <div>
                            {expiryBadge ? (
                              <span className={`badge ${expiryBadge.class}`}>{expiryBadge.text}</span>
                            ) : (
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {new Date(product.expDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td>
                        <div className="flex gap-2">
                          {canEdit && (
                            <button
                              onClick={() => handleEdit(product)}
                              className="p-2 text-gray-600 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(product._id)}
                              className="p-2 text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} products
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                disabled={pagination.page === 1}
                className="btn btn-secondary"
              >
                Previous
              </button>
              <button
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                disabled={pagination.page === pagination.totalPages}
                className="btn btn-secondary"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h2>
              <button
                onClick={() => {
                  setShowModal(false)
                  setEditingProduct(null)
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Product Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">SKU</label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                    className="input"
                    placeholder="Auto-generated if empty"
                  />
                </div>
                <div>
                  <label className="label">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map(c => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Warehouse *</label>
                  <select
                    value={formData.warehouse}
                    onChange={(e) => setFormData({ ...formData, warehouse: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Select warehouse</option>
                    {warehouses.map(w => (
                      <option key={w._id} value={w._id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Quantity</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="input"
                    min="0"
                  />
                </div>
                <div>
                  <label className="label">Min Stock Level</label>
                  <input
                    type="number"
                    value={formData.minStockLevel}
                    onChange={(e) => setFormData({ ...formData, minStockLevel: e.target.value })}
                    className="input"
                    min="0"
                  />
                </div>
                <div>
                  <label className="label">Cost Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.costPrice}
                    onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Selling Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Manufacturing Date</label>
                  <input
                    type="date"
                    value={formData.mfgDate}
                    onChange={(e) => setFormData({ ...formData, mfgDate: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Expiry Date</label>
                  <input
                    type="date"
                    value={formData.expDate}
                    onChange={(e) => setFormData({ ...formData, expDate: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="input"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="discontinued">Discontinued</option>
                  </select>
                </div>
                <div>
                  <label className="label">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    className="input"
                    placeholder="electronics, food, etc."
                  />
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input"
                  rows="3"
                  maxLength={500}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingProduct(null)
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  {editingProduct ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
