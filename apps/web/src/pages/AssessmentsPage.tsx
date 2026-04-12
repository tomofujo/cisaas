import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ClipboardCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, formatDate, getStatusColor } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth'
import { assessmentApi } from '@/lib/api'
import type { Assessment } from '@/types'

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  if (score >= 40) return 'text-orange-600'
  return 'text-red-600'
}

export default function AssessmentsPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [igFilter, setIgFilter] = useState<string>('all')
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchAssessments() {
      if (!user?.organisationId) {
        setIsLoading(false)
        return
      }
      try {
        const data = await assessmentApi.list(user.organisationId)
        setAssessments(data)
      } catch {
        // API may return empty if no assessments yet
      } finally {
        setIsLoading(false)
      }
    }
    fetchAssessments()
  }, [user?.organisationId])

  const filtered = assessments.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false
    if (igFilter !== 'all' && a.implementationGroup !== igFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Assessments</h1>
          <p className="text-muted-foreground">Manage your CIS Controls compliance assessments</p>
        </div>
        <Button onClick={() => navigate('/assessments/new')} className="gap-2">
          <Plus className="h-4 w-4" />
          New Assessment
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="not_started">Not Started</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={igFilter} onValueChange={setIgFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by IG" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All IGs</SelectItem>
            <SelectItem value="IG1">IG1</SelectItem>
            <SelectItem value="IG2">IG2</SelectItem>
            <SelectItem value="IG3">IG3</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <ClipboardCheck className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">
              {isLoading ? 'Loading assessments...' : 'No assessments yet'}
            </h3>
            {!isLoading && (
              <>
                <p className="text-sm text-muted-foreground mb-1">
                  Create your first CIS Controls assessment to begin evaluating your security posture.
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  Each assessment walks you through all 153 safeguards across the 18 CIS Controls.
                </p>
                <Button onClick={() => navigate('/assessments/new')} className="gap-2">
                  <Plus className="h-4 w-4" />
                  New Assessment
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((assessment) => (
            <Card
              key={assessment.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/assessments/${assessment.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base font-semibold leading-tight">
                    {assessment.name}
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className={cn('shrink-0 text-xs', getStatusColor(assessment.status))}
                  >
                    {assessment.status.replace('_', ' ')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Compliance Score</span>
                  <span className={cn('text-lg font-bold', getScoreColor(assessment.overallScore))}>
                    {assessment.overallScore}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${assessment.overallScore}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>
                    <span className="font-medium">IG Level:</span>{' '}
                    <Badge variant="outline" className="text-xs ml-1">
                      {assessment.implementationGroup}
                    </Badge>
                  </div>
                  <div>
                    <span className="font-medium">Assessor:</span> {assessment.createdBy}
                  </div>
                  <div>
                    <span className="font-medium">Created:</span> {formatDate(assessment.createdAt)}
                  </div>
                  <div>
                    <span className="font-medium">Updated:</span> {formatDate(assessment.updatedAt)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
