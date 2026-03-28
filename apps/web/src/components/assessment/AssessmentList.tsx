import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn, formatDate, getStatusColor } from '@/lib/utils'
import type { Assessment } from '@/types'

interface AssessmentListProps {
  assessments: Assessment[]
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  if (score >= 40) return 'text-orange-600'
  return 'text-red-600'
}

export function AssessmentList({ assessments }: AssessmentListProps) {
  const navigate = useNavigate()

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {assessments.map((assessment) => (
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
  )
}
