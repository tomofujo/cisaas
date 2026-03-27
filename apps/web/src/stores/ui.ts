import { create } from 'zustand'
import type { Notification } from '@/types'

interface UIState {
  sidebarCollapsed: boolean
  notificationCount: number
  notifications: Notification[]
  isAIPanelOpen: boolean
  globalLoading: boolean
  theme: 'light' | 'dark' | 'system'
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setNotifications: (notifications: Notification[]) => void
  addNotification: (notification: Notification) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  setAIPanelOpen: (open: boolean) => void
  setGlobalLoading: (loading: boolean) => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
}

export const useUIStore = create<UIState>((set, get) => ({
  sidebarCollapsed: false,
  notificationCount: 0,
  notifications: [],
  isAIPanelOpen: false,
  globalLoading: false,
  theme: 'light',

  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  setNotifications: (notifications) =>
    set({
      notifications,
      notificationCount: notifications.filter((n) => !n.read).length,
    }),

  addNotification: (notification) => {
    const current = get().notifications
    const updated = [notification, ...current]
    set({
      notifications: updated,
      notificationCount: updated.filter((n) => !n.read).length,
    })
  },

  markNotificationRead: (id) => {
    const updated = get().notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    )
    set({
      notifications: updated,
      notificationCount: updated.filter((n) => !n.read).length,
    })
  },

  markAllNotificationsRead: () => {
    const updated = get().notifications.map((n) => ({ ...n, read: true }))
    set({ notifications: updated, notificationCount: 0 })
  },

  setAIPanelOpen: (open) => set({ isAIPanelOpen: open }),

  setGlobalLoading: (loading) => set({ globalLoading: loading }),

  setTheme: (theme) => {
    set({ theme })
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else if (theme === 'light') {
      root.classList.remove('dark')
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.classList.toggle('dark', prefersDark)
    }
  },
}))
