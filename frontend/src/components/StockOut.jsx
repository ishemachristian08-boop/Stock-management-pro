import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { productsAPI, stockAPI } from '../services/api'
import toast from 'react-hot-toast'

export default function StockOut() {
  const [products, setProducts] = useState([])
  const [formData, setFormData] = useState({
    product: '',
    quantity: '',
    sellingPrice: '',
    customerName: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      // Get product details for unitPrice
      const product = products.find(p => p._id === formData.product)
      if (!product) {
        toast.error('Please select a product')
        return
      }

      const cart = [{
        product: formData.product,
        quantity: parseInt(formData.quantity),
        unitPrice: product.unitPrice,
        sellingPrice: parseFloat(formData.sellingPrice),
      }]

      await stockAPI.createStockOut({
        cart,
        customerName: formData.customerName,
      })
      toast.success('Stock out recorded successfully')
      setFormData({
        product: '',
        quantity: '',
        sellingPrice: '',
        customerName: '',
      })
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Failed to record stock out')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Record Stock Out</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Product
              </label>
              <select
                value={formData.product}
                onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                className="input"
                required
              >
                <option value="">Select product</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>{p.name} (Stock: {p.quantity})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Quantity
                </label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="input"
                  required
                  min="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Selling Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.sellingPrice}
                  onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                  className="input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Customer / Recipient
              </label>
              <input
                type="text"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                className="input"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Plus size={20} />
                  Record Stock Out
                </>
              )}
            </button>
          </form>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Stock Out</h3>
          <p className="text-gray-600 dark:text-gray-400">No recent stock out records</p>
        </div>
      </div>
    </motion.div>
  )
}
