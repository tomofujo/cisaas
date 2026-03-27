import { useUIStore } from '@/stores/ui'

export function useNotifications() {
  const notifications = useUIStore((s) => s.notifications)
  const notificationCount = useUIStore((s) => s.notificationCount)
  const setNotifications = useUIStore((s) => s.setNotifications)
  const addNotification = useUIStore((s) => s.addNotification)
  const markNotificationRead = useUIStore((s) => s.markNotificationRead)
  const markAllNotificationsRead = useUIStore((s) => s.markAllNotificationsRead)

  return {
    notifications,
    notificationCount,
    setNotifications,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
  }
}
