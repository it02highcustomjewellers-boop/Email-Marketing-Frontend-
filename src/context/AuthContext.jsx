import { createContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/auth.api'
export const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    authApi.me()
      .then((response) => setUser(response.user))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false))
  }, [])

  const value = useMemo(() => ({
    user,
    isLoading,
    login: (nextUser) => {
      setUser(nextUser)
    },
    updateUser: (changes) => {
      setUser((currentUser) =>
        currentUser ? { ...currentUser, ...changes } : currentUser,
      )
    },
    logout: async () => {
      // The server revokes this browser session before the UI is cleared. 
      const serverLogout = authApi.logout()
      setUser(null)
      try { await serverLogout } catch { /* A local logout must still work. */ }
    },
  }), [isLoading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
