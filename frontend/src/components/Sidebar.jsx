import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Package,
  FolderOpen,
  Users,
  Warehouse,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Shield,
  Scale
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'manager', 'cashier'] },
  { to: '/products', icon: Package, label: 'Products', roles: ['admin', 'manager', 'cashier'] },
  { to: '/categories', icon: FolderOpen, label: 'Categories', roles: ['admin', 'manager'] },
  { to: '/suppliers', icon: Users, label: 'Suppliers', roles: ['admin', 'manager'] },
  { to: '/warehouses', icon: Warehouse, label: 'Warehouses', roles: ['admin', 'manager'] },
  { to: '/inventory', icon: ClipboardList, label: 'Inventory', roles: ['admin', 'manager', 'cashier'] },
  { to: '/adjustments', icon: Scale, label: 'Adjustments', roles: ['admin', 'manager'] },
  { to: '/analytics', icon: BarChart3, label: 'Analytics', roles: ['admin', 'manager'] },
  { to: '/notifications', icon: Bell, label: 'Notifications', roles: ['admin', 'manager', 'cashier'] },
  { to: '/audit', icon: FileText, label: 'Audit Logs', roles: ['admin', 'manager'] },
  { to: '/users', icon: Shield, label: 'Users', roles: ['admin'] },
  { to: '/settings', icon: Settings, label: 'Settings', roles: ['admin', 'manager', 'cashier'] },
]

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user, logout, hasRole } = useAuth()

  const visibleNavItems = navItems.filter(item => hasRole(item.roles))

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 260 }}
      className="bg-white dark:bg-dark-card border-r border-gray-200 dark:border-dark-border flex flex-col h-screen fixed left-0 top-0 z-30"
    >
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-dark-border">
        {!collapsed && (
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xl font-bold text-primary-600 dark:text-primary-400"
          >
            StockPro
          </motion.h1>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <item.icon size={20} />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-200 dark:border-dark-border">
        {!collapsed && user && (
          <div className="mb-3 px-2">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {user.username}
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400 capitalize">
              {user.role}
            </p>
          </div>
        )}
        <button
          onClick={logout}
          className="sidebar-link w-full text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
        >
          <LogOut size={20} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </motion.aside>
  )
}
