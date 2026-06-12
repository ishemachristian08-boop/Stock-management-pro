import { useState } from 'react'
import { motion } from 'framer-motion'
import StockIn from '../components/StockIn'
import StockOut from '../components/StockOut'
import InventoryHistory from '../components/InventoryHistory'

export default function Inventory() {
  const [activeTab, setActiveTab] = useState('stock-in')

  const tabs = [
    { id: 'stock-in', label: 'Stock In', icon: '📥' },
    { id: 'stock-out', label: 'Stock Out', icon: '📤' },
    { id: 'history', label: 'History', icon: '📋' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Inventory Management</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Track stock movements and inventory history</p>
      </div>

      <div className="card p-2">
        <div className="flex border-b border-gray-200 dark:border-dark-border">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-b-2 border-primary-600 text-primary-600 dark:text-primary-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'stock-in' && <StockIn />}
          {activeTab === 'stock-out' && <StockOut />}
          {activeTab === 'history' && <InventoryHistory />}
        </div>
      </div>
    </motion.div>
  )
}
