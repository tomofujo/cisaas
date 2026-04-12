import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Organisation, User } from '@/types'
import { orgApi } from '@/lib/api'

interface OrgState {
  currentOrg: Organisation | null
  members: User[]
  isLoading: boolean
  setCurrentOrg: (org: Organisation) => void
  fetchOrg: (id: string) => Promise<void>
  fetchMembers: (orgId: string) => Promise<void>
  updateOrg: (id: string, data: Partial<Organisation>) => Promise<void>
}

export const useOrgStore = create<OrgState>()(
  persist(
    (set) => ({
      currentOrg: null,
      members: [],
      isLoading: false,

      setCurrentOrg: (org) => set({ currentOrg: org }),

      fetchOrg: async (id) => {
        set({ isLoading: true })
        try {
          const org = await orgApi.get(id)
          set({ currentOrg: org, isLoading: false })
        } catch {
          set({ isLoading: false })
        }
      },

      fetchMembers: async (orgId) => {
        try {
          const members = await orgApi.getMembers(orgId)
          set({ members })
        } catch {
          // ignore
        }
      },

      updateOrg: async (id, data) => {
        try {
          const updated = await orgApi.update(id, data)
          set({ currentOrg: updated })
        } catch (error) {
          throw error
        }
      },
    }),
    {
      name: 'cisforge-org',
      partialize: (state) => ({ currentOrg: state.currentOrg }),
    }
  )
)
