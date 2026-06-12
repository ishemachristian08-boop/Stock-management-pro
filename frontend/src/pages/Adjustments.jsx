import { useState, useEffect } from 'react'
import { adjustmentsAPI, productsAPI, warehousesAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Plus, Search, Filter, X } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Adjustments() {
  const { hasRole } = useAuth()
  const [adjustments, setAdjustments] = useState([])
  const [products, setProducts] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filters, setFilters] = useState({
    product: '',
    warehouse: '',
    reason: '',
    startDate: '',
    endDate: ''
  })
  const [formData, setFormData] = useState({
    product: '',
    warehouse: '',
    quantityChange: '',
    reason: 'damaged',
    notes: ''
  })

  const canCreate = hasRole(['admin', 'manager'])

  useEffect(() => {
    fetchAdjustments()
    fetchProducts()
    fetchWarehouses()
  }, [filters])

  const fetchAdjustments = async () => {
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([_, v]) => v !== '')
      )
      const res = await adjustmentsAPI.getAll(params)
      setAdjustments(res.data)
    } catch (error) {
      toast.error('Failed to fetch adjustments')
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async () => {
    try {
      const res = await productsAPI.getAll({ limit: 100 })
      setProducts(res.data)
    } catch (error) {
      console.error('Failed to fetch products')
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
      await adjustmentsAPI.create(formData)
      toast.success('Adjustment recorded successfully')
      setShowModal(false)
      setFormData({
        product: '',
        warehouse: '',
        quantityChange: '',
        reason: 'damaged',
        notes: ''
      })
      fetchAdjustments()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const clearFilters = () => {
    setFilters({
      product: '',
      warehouse: '',
      reason: '',
      startDate: '',
      endDate: ''
    })
  }

  const getReasonBadge = (reason) => {
    const colors = {
      damaged: 'badge-danger',
      lost: 'badge-warning',
      expired: 'badge-warning',
      returned: 'badge-success',
      manual_correction: 'badge-info',
      theft: 'badge-danger',
      other: 'badge-gray'
    }
    return colors[reason] || 'badge-gray'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory Adjustments</h1>
          <p className="text-gray-600 dark:text-gray-400">Track inventory changes and corrections</p>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowModal(true)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Adjustment
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <h3 className="font-medium text-gray-900 dark:text-white">Filters</h3>
          <button
            onClick={clearFilters}
            className="ml-auto text-sm text-primary-600 hover:text-primary-700"
          >
            Clear all
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <select
            value={filters.product}
            onChange={(e) => setFilters({ ...filters, product: e.target.value })}
            className="input"
          >
            <option value="">All Products</option>
            {products.map(p => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
          <select
            value={filters.warehouse}
            onChange={(e) => setFilters({ ...filters, warehouse: e.target.value })}
            className="input"
          >
            <option value="">All Warehouses</option>
            {warehouses.map(w => (
              <option key={w._id} value={w._id}>{w.name}</option>
            ))}
          </select>
          <select
            value={filters.reason}
            onChange={(e) => setFilters({ ...filters, reason: e.target.value })}
            className="input"
          >
            <option value="">All Reasons</option>
            <option value="damaged">Damaged</option>
            <option value="lost">Lost</option>
            <option value="expired">Expired</option>
            <option value="returned">Returned</option>
            <option value="manual_correction">Manual Correction</option>
            <option value="theft">Theft</option>
            <option value="other">Other</option>
          </select>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            className="input"
            placeholder="Start date"
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            className="input"
            placeholder="End date"
          />
        </div>
      </div>

      {/* Adjustments Table */}
      <div className="card overflow-hidden p-0">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : adjustments.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">No adjustments found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Warehouse</th>
                  <th>Change</th>
                  <th>Previous</th>
                  <th>New Qty</th>
                  <th>Reason</th>
                  <th>Adjusted By</th>
                </tr>
              </thead>
              <tbody>
                {adjustments.map((adj) => (
                  <tr key={adj._id}>
                    <td>{new Date(adj.createdAt).toLocaleDateString()}</td>
                    <td>{adj.product?.name || 'N/A'}</td>
                    <td>{adj.warehouse?.name || 'N/A'}</td>
                    <td>
                      <span className={adj.quantityChange > 0 ? 'text-green-600' : 'text-red-600'}>
                        {adj.quantityChange > 0 ? '+' : ''}{adj.quantityChange}
                      </span>
                    </td>
                    <td>{adj.previousQuantity}</td>
                    <td>{adj.newQuantity}</td>
                    <td>
                      <span className={`badge ${getReasonBadge(adj.reason)}`}>
                        {adj.reason.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>{adj.adjustedBy?.username || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                New Inventory Adjustment
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Product</label>
                <select
                  value={formData.product}
                  onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                  className="input"
                  required
                >
                  <option value="">Select product</option>
                  {products.map(p => (
                    <option key={p._id} value={p._id}>{p.name} (Stock: {p.quantity})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Warehouse</label>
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
                <label className="label">Quantity Change</label>
                <input
                  type="number"
                  value={formData.quantityChange}
                  onChange={(e) => setFormData({ ...formData, quantityChange: e.target.value })}
                  className="input"
                  required
                  placeholder="Use negative for reduction"
                />
                <p className="text-xs text-gray-500 mt-1">Use negative numbers to reduce stock</p>
              </div>
              <div>
                <label className="label">Reason</label>
                <select
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="input"
                  required
                >
                  <option value="damaged">Damaged</option>
                  <option value="lost">Lost</option>
                  <option value="expired">Expired</option>
                  <option value="returned">Returned</option>
                  <option value="manual_correction">Manual Correction</option>
                  <option value="theft">Theft</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="label">Notes (optional)</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input"
                  rows="3"
                  maxLength={500}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Record Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
