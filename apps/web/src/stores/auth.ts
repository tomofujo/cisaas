import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types'
import { authApi } from '@/lib/api'

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User) => void
  initialize: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true })
        try {
          const { token, user } = await authApi.login(email, password)
          localStorage.setItem('cisforge_token', token)
          set({ user, token, isAuthenticated: true, isLoading: false })
        } catch (error) {
          set({ isLoading: false })
          throw error
        }
      },

      logout: async () => {
        try {
          await authApi.logout()
        } catch {
          // ignore logout errors
        } finally {
          localStorage.removeItem('cisforge_token')
          set({ user: null, token: null, isAuthenticated: false })
        }
      },

      setUser: (user: User) => set({ user }),

      initialize: async () => {
        const token = localStorage.getItem('cisforge_token')
        if (!token) {
          set({ isLoading: false })
          return
        }
        // If demo token, keep existing state
        if (token === 'demo-token') {
          const currentUser = get().user
          if (currentUser) {
            set({ isAuthenticated: true, isLoading: false })
            return
          }
          // Demo token but no user in state - clear it
          localStorage.removeItem('cisforge_token')
          set({ isLoading: false })
          return
        }
        set({ isLoading: true })
        try {
          const user = await authApi.me()
          set({ user, token, isAuthenticated: true, isLoading: false })
        } catch {
          localStorage.removeItem('cisforge_token')
          set({ user: null, token: null, isAuthenticated: false, isLoading: false })
        }
      },
    }),
    {
      name: 'cisforge-auth',
      partialize: (state) => ({ token: state.token }),
    }
  )
)

// Demo user for development - bypasses API entirely
export function useDemoAuth() {
  const demoUser: User = {
    id: 'user-1',
    email: 'demo@cisforge.io',
    name: 'Alex Chen',
    role: 'admin',
    organisationId: 'org-1',
    createdAt: new Date().toISOString(),
    avatarUrl: undefined,
  }
  localStorage.setItem('cisforge_token', 'demo-token')
  useAuthStore.setState({ user: demoUser, isAuthenticated: true, token: 'demo-token', isLoading: false })
}
