import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI, usersAPI } from '../services/api'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      authAPI.getUser().then(userData => {
        setUser(userData.data)
        setLoading(false)
      }).catch(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('role')
        setLoading(false)
      })
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (username, password) => {
    const data = await authAPI.login(username, password)
    localStorage.setItem('token', data.token)
    localStorage.setItem('role', data.user.role)
    setUser(data.user)
    return data
  }

  const register = async (userData) => {
    const data = await authAPI.register(userData)
    localStorage.setItem('token', data.token)
    localStorage.setItem('role', data.user.role)
    setUser(data.user)
    return data
  }

  const logout = async () => {
    try {
      await authAPI.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      setUser(null)
    }
  }

  const updateUser = (userData) => {
    setUser(prev => ({ ...prev, ...userData }))
  }

  const hasRole = (roles) => {
    if (!user) return false
    if (Array.isArray(roles)) {
      return roles.includes(user.role)
    }
    return user.role === roles
  }

  const isAdmin = () => hasRole('admin')
  const isManager = () => hasRole(['admin', 'manager'])
  const isCashier = () => hasRole(['admin', 'manager', 'cashier'])

  const value = {
    user,
    login,
    register,
    logout,
    updateUser,
    loading,
    isAuthenticated: !!user,
    hasRole,
    isAdmin,
    isManager,
    isCashier,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
