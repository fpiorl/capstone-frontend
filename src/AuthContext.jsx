import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  clearStoredToken,
  getStoredToken,
  login as loginRequest,
  register as registerRequest,
} from './api'

// Store nel localstorage l'email dell'utente loggato
const USER_KEY = 'rag_user_email'

// React authentication context provider
const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const storedToken = getStoredToken()
    const storedEmail = localStorage.getItem(USER_KEY)
    if (storedToken) {
      setToken(storedToken)
      if (storedEmail) {
        setUser({ email: storedEmail })
      }
    }
  }, [])

  const login = async (email, password) => {
    const data = await loginRequest(email, password)
    if (data?.accessToken) {
      setToken(data.accessToken)
      setUser({ email })
      localStorage.setItem(USER_KEY, email)
    }
    return data
  }

  const register = (email, password) => registerRequest(email, password)

  const logout = () => {
    clearStoredToken()
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      token,
      login,
      register,
      logout,
      isAuthenticated: Boolean(token),
    }),
    [token, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}



export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve essere chiamato da AuthProvider')
  }
  return context
}
