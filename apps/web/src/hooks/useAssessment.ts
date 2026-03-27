import { useState, useCallback } from 'react'
import { assessmentApi } from '@/lib/api'
import type { Assessment, SafeguardAssessment } from '@/types'

export function useAssessment(assessmentId?: string) {
  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchAssessment = useCallback(async (id: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await assessmentApi.get(id)
      setAssessment(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch assessment')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const updateSafeguard = useCallback(async (
    safeguardId: string,
    data: Partial<SafeguardAssessment>
  ) => {
    if (!assessmentId) return
    try {
      const updated = await assessmentApi.updateSafeguard(assessmentId, safeguardId, data)
      setAssessment((prev) => {
        if (!prev) return null
        return {
          ...prev,
          safeguardAssessments: prev.safeguardAssessments.map((sa) =>
            sa.safeguardId === safeguardId ? updated : sa
          ),
        }
      })
    } catch (err) {
      throw err instanceof Error ? err : new Error('Failed to update safeguard')
    }
  }, [assessmentId])

  return { assessment, isLoading, error, fetchAssessment, updateSafeguard, setAssessment }
}
