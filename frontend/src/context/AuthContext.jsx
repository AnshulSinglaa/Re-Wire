// context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../utils/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('rewire_token')
    if (token) {
      api.auth.me()
        .then(d => setUser(d.user))
        .catch(() => localStorage.removeItem('rewire_token'))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  function login(token, userData) {
    localStorage.setItem('rewire_token', token)
    setUser(userData)
  }

  function logout() {
    localStorage.removeItem('rewire_token')
    setUser(null)
  }

  function refreshUser() {
    return api.auth.me().then(d => setUser(d.user))
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
