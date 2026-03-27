import { AlertTriangle, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { GapAnalysis } from '@/types'

interface GapSummaryCardsProps {
  gaps: GapAnalysis[]
}

function getPriorityBadgeVariant(priority: string): 'destructive' | 'warning' | 'info' | 'secondary' {
  switch (priority) {
    case 'critical': return 'destructive'
    case 'high': return 'warning'
    case 'medium': return 'info'
    default: return 'secondary'
  }
}

export function GapSummaryCards({ gaps }: GapSummaryCardsProps) {
  const topGaps = gaps.slice(0, 5)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            <CardTitle className="text-base font-semibold">Critical Gaps</CardTitle>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/assessments" className="flex items-center gap-1 text-sm">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">Top {topGaps.length} safeguards needing immediate attention</p>
      </CardHeader>
      <CardContent>
        {topGaps.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">No critical gaps identified</p>
            <p className="text-xs mt-1">Complete an assessment to identify gaps</p>
          </div>
        ) : (
          <div className="space-y-3">
            {topGaps.map((gap) => (
              <div
                key={gap.safeguardId}
                className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {gap.safeguardId}
                    </span>
                    <Badge variant={getPriorityBadgeVariant(gap.priority)} className="text-xs">
                      {gap.priority}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium mt-1 line-clamp-1">{gap.safeguardTitle}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-muted-foreground">
                      Maturity: {gap.currentMaturity} → {gap.targetMaturity}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Effort: {gap.estimatedEffort}
                    </span>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" asChild>
                  <Link to={`/assessments`}>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
