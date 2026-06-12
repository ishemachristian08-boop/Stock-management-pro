import { useState, useEffect } from 'react'
import { warehousesAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Plus, Edit, Trash2, Search, Package } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Warehouses() {
  const { hasRole } = useAuth()
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    manager: '',
    capacity: '',
    contactInfo: {
      phone: '',
      email: '',
      address: ''
    }
  })

  const canEdit = hasRole(['admin', 'manager'])
  const canDelete = hasRole(['admin'])

  useEffect(() => {
    fetchWarehouses()
  }, [searchTerm])

  const fetchWarehouses = async () => {
    try {
      const params = searchTerm ? { search: searchTerm } : {}
      const res = await warehousesAPI.getAll(params)
      setWarehouses(res.data)
    } catch (error) {
      toast.error('Failed to fetch warehouses')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingWarehouse) {
        await warehousesAPI.update(editingWarehouse._id, formData)
        toast.success('Warehouse updated successfully')
      } else {
        await warehousesAPI.create(formData)
        toast.success('Warehouse created successfully')
      }
      setShowModal(false)
      setEditingWarehouse(null)
      setFormData({
        name: '',
        location: '',
        manager: '',
        capacity: '',
        contactInfo: { phone: '', email: '', address: '' }
      })
      fetchWarehouses()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    }
  }

  const handleEdit = (warehouse) => {
    setEditingWarehouse(warehouse)
    setFormData({
      name: warehouse.name,
      location: warehouse.location,
      manager: warehouse.manager?._id || '',
      capacity: warehouse.capacity || '',
      contactInfo: warehouse.contactInfo || { phone: '', email: '', address: '' }
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this warehouse?')) return
    try {
      await warehousesAPI.delete(id)
      toast.success('Warehouse deleted successfully')
      fetchWarehouses()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Warehouses</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your warehouse locations</p>
        </div>
        {canEdit && (
          <button
            onClick={() => {
              setEditingWarehouse(null)
              setFormData({
                name: '',
                location: '',
                manager: '',
                capacity: '',
                contactInfo: { phone: '', email: '', address: '' }
              })
              setShowModal(true)
            }}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Warehouse
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search warehouses..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input pl-10"
        />
      </div>

      {/* Warehouses Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : warehouses.length === 0 ? (
        <div className="card text-center py-12">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">No warehouses found</h3>
          <p className="text-gray-600 dark:text-gray-400">Get started by creating a new warehouse.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {warehouses.map((warehouse) => (
            <div key={warehouse._id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                  <Package className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                </div>
                <div className="flex gap-2">
                  {canEdit && (
                    <button
                      onClick={() => handleEdit(warehouse)}
                      className="p-2 text-gray-600 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(warehouse._id)}
                      className="p-2 text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                {warehouse.name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                {warehouse.location}
              </p>
              {warehouse.manager && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Manager: {warehouse.manager.username}
                </p>
              )}
              {warehouse.capacity && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Capacity: {warehouse.capacity}
                </p>
              )}
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <span className={`badge ${warehouse.isActive ? 'badge-success' : 'badge-gray'}`}>
                  {warehouse.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {editingWarehouse ? 'Edit Warehouse' : 'Add Warehouse'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Capacity (optional)</label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  className="input"
                  min="0"
                />
              </div>
              <div>
                <label className="label">Contact Phone (optional)</label>
                <input
                  type="tel"
                  value={formData.contactInfo.phone}
                  onChange={(e) => setFormData({
                    ...formData,
                    contactInfo: { ...formData.contactInfo, phone: e.target.value }
                  })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Contact Email (optional)</label>
                <input
                  type="email"
                  value={formData.contactInfo.email}
                  onChange={(e) => setFormData({
                    ...formData,
                    contactInfo: { ...formData.contactInfo, email: e.target.value }
                  })}
                  className="input"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingWarehouse(null)
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  {editingWarehouse ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
