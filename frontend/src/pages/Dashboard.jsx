import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Package,
  FolderOpen,
  Users,
  DollarSign,
  AlertTriangle,
  XCircle,
  TrendingUp,
} from 'lucide-react'
import { productsAPI, companiesAPI, suppliersAPI } from '../services/api'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts'

const statCards = [
  { title: 'Total Products', icon: Package, color: 'bg-blue-500', key: 'products' },
  { title: 'Total Companies', icon: FolderOpen, color: 'bg-green-500', key: 'companies' },
  { title: 'Total Suppliers', icon: Users, color: 'bg-purple-500', key: 'suppliers' },
  { title: 'Stock Value', icon: DollarSign, color: 'bg-yellow-500', key: 'value' },
  { title: 'Low Stock', icon: AlertTriangle, color: 'bg-orange-500', key: 'lowStock' },
  { title: 'Out of Stock', icon: XCircle, color: 'bg-red-500', key: 'outOfStock' },
  { title: "Today's Transactions", icon: TrendingUp, color: 'bg-indigo-500', key: 'transactions' },
]

export default function Dashboard() {
  const [data, setData] = useState({
    products: [],
    companies: [],
    suppliers: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [products, companies, suppliers] = await Promise.all([
          productsAPI.getAll(),
          companiesAPI.getAll(),
          suppliersAPI.getAll(),
        ])
        setData({ products, companies, suppliers })
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const stats = {
    products: data.products.length,
    companies: data.companies.length,
    suppliers: data.suppliers.length,
    value: data.products.reduce((sum, p) => sum + (p.quantity * p.unitPrice || 0), 0),
    lowStock: data.products.filter(p => p.quantity < 10 && p.quantity > 0).length,
    outOfStock: data.products.filter(p => p.quantity === 0).length,
    transactions: 0,
  }

  const chartData = data.products.slice(0, 10).map(p => ({
    name: p.name,
    quantity: p.quantity,
    value: p.quantity * (p.unitPrice || 0),
  }))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Welcome back! Here's your inventory overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="card p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {card.key === 'value' ? `$${stats[card.key].toLocaleString()}` : stats[card.key]}
                </p>
              </div>
              <div className={`p-3 rounded-lg ${card.color} bg-opacity-10`}>
                <card.icon className={`text-${card.color.replace('bg-', '')}`} size={24} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Stock Overview</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="name" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgb(30 41 59)',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                }}
              />
              <Bar dataKey="quantity" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Inventory Value Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="name" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgb(30 41 59)',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                }}
              />
              <Line type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </motion.div>
  )
}
