import { useOrgStore } from '@/stores/org'

export function useOrganisation() {
  const currentOrg = useOrgStore((s) => s.currentOrg)
  const members = useOrgStore((s) => s.members)
  const isLoading = useOrgStore((s) => s.isLoading)
  const fetchOrg = useOrgStore((s) => s.fetchOrg)
  const fetchMembers = useOrgStore((s) => s.fetchMembers)
  const updateOrg = useOrgStore((s) => s.updateOrg)
  const setCurrentOrg = useOrgStore((s) => s.setCurrentOrg)

  return { currentOrg, members, isLoading, fetchOrg, fetchMembers, updateOrg, setCurrentOrg }
}
