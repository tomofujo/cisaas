import { Zap, Clock, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Recommendation {
  id: string
  title: string
  description: string
  effort: 'low' | 'medium' | 'high'
  safeguardId?: string
}

interface RecommendationCardProps {
  quickWins: Recommendation[]
  shortTerm: Recommendation[]
  longTerm: Recommendation[]
  onAction?: (recommendation: Recommendation) => void
}

const effortConfig = {
  low: { label: 'Low Effort', color: 'bg-green-100 text-green-700' },
  medium: { label: 'Medium Effort', color: 'bg-yellow-100 text-yellow-700' },
  high: { label: 'High Effort', color: 'bg-red-100 text-red-700' },
}

function RecommendationItem({
  item,
  onAction,
}: {
  item: Recommendation
  onAction?: (item: Recommendation) => void
}) {
  const effort = effortConfig[item.effort]
  return (
    <div className="flex items-start gap-3 p-3 rounded-md border bg-background hover:bg-muted/50 transition-colors">
      <CheckCircle2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium leading-tight">{item.title}</p>
          <Badge variant="outline" className={cn('text-xs shrink-0', effort.color)}>
            {effort.label}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
        <div className="flex items-center gap-2">
          {item.safeguardId && (
            <Badge variant="outline" className="text-xs font-mono">
              {item.safeguardId}
            </Badge>
          )}
          {onAction && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs gap-1 ml-auto"
              onClick={() => onAction(item)}
            >
              Create Task <ArrowRight className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export function RecommendationCard({
  quickWins,
  shortTerm,
  longTerm,
  onAction,
}: RecommendationCardProps) {
  const sections = [
    {
      title: 'Quick Wins',
      icon: Zap,
      color: 'text-green-600',
      items: quickWins,
      description: 'Low-effort improvements with immediate impact',
    },
    {
      title: 'Short-Term Actions',
      icon: Clock,
      color: 'text-blue-600',
      items: shortTerm,
      description: 'Complete within the next 30 days',
    },
    {
      title: 'Long-Term Improvements',
      icon: ArrowRight,
      color: 'text-purple-600',
      items: longTerm,
      description: 'Strategic initiatives for the next quarter',
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">AI Recommendations</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {sections.map((section) => (
          <div key={section.title} className="space-y-3">
            <div className="flex items-center gap-2">
              <section.icon className={cn('h-4 w-4', section.color)} />
              <h3 className="text-sm font-semibold">{section.title}</h3>
              <span className="text-xs text-muted-foreground">- {section.description}</span>
            </div>
            {section.items.length > 0 ? (
              <div className="space-y-2">
                {section.items.map((item) => (
                  <RecommendationItem key={item.id} item={item} onAction={onAction} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic pl-6">
                No recommendations in this category.
              </p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
