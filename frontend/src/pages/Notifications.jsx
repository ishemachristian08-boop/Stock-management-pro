import { useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, Check, AlertTriangle, XCircle, Info, Package } from 'lucide-react'

const notifications = [
  {
    id: 1,
    type: 'warning',
    title: 'Low Stock Alert',
    message: 'Product "Paracetamol" is running low on stock (5 units remaining)',
    time: '2 hours ago',
    read: false,
  },
  {
    id: 2,
    type: 'error',
    title: 'Out of Stock',
    message: 'Product "Amoxicillin" is out of stock',
    time: '5 hours ago',
    read: false,
  },
  {
    id: 3,
    type: 'info',
    title: 'New Supplier Added',
    message: 'Supplier "MediCare Supplies" has been added to the system',
    time: '1 day ago',
    read: true,
  },
  {
    id: 4,
    type: 'success',
    title: 'Stock In Completed',
    message: '50 units of "Ibuprofen" added to inventory',
    time: '2 days ago',
    read: true,
  },
]

const iconMap = {
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
  success: Check,
}

const colorMap = {
  warning: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30',
  error: 'text-red-600 bg-red-100 dark:bg-red-900/30',
  info: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
  success: 'text-green-600 bg-green-100 dark:bg-green-900/30',
}

export default function Notifications() {
  const [notifs, setNotifs] = useState(notifications)

  const markAsRead = (id) => {
    setNotifs(notifs.map(n => n.id === id ? { ...n, read: true } : n))
  }

  const markAllAsRead = () => {
    setNotifs(notifs.map(n => ({ ...n, read: true })))
  }

  const unreadCount = notifs.filter(n => !n.read).length

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Notifications</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            You have {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllAsRead} className="btn-secondary">
            Mark all as read
          </button>
        )}
      </div>

      <div className="space-y-4">
        {notifs.map((notification, index) => {
          const Icon = iconMap[notification.type]
          return (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`card p-4 flex items-start gap-4 ${
                !notification.read ? 'border-l-4 border-l-primary-500' : ''
              }`}
            >
              <div className={`p-2 rounded-lg ${colorMap[notification.type]}`}>
                <Icon size={20} />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{notification.title}</h3>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">{notification.message}</p>
                    <p className="text-sm text-gray-500 mt-2">{notification.time}</p>
                  </div>
                  {!notification.read && (
                    <button
                      onClick={() => markAsRead(notification.id)}
                      className="p-2 text-gray-400 hover:text-gray-600"
                    >
                      <Check size={18} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )
        })}
        {notifs.length === 0 && (
          <div className="card p-12 text-center">
            <Bell className="mx-auto text-gray-400 mb-4" size={48} />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No notifications</h3>
            <p className="text-gray-600 dark:text-gray-400 mt-2">You're all caught up!</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}
