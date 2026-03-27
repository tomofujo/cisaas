import { useState } from 'react'
import { ChevronDown, ChevronUp, Paperclip, Bot, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, getMaturityLabel } from '@/lib/utils'
import type { SafeguardAssessment, SafeguardStatus, MaturityLevel } from '@/types'

interface SafeguardCardProps {
  safeguardAssessment: SafeguardAssessment
  onUpdate: (data: Partial<SafeguardAssessment>) => Promise<void>
  onRequestAI?: () => void
}

const statusOptions: { value: SafeguardStatus; label: string; color: string }[] = [
  { value: 'not_started', label: 'Not Started', color: 'bg-gray-100 text-gray-700' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-blue-100 text-blue-700' },
  { value: 'implemented', label: 'Implemented', color: 'bg-green-100 text-green-700' },
  { value: 'not_applicable', label: 'Not Applicable', color: 'bg-gray-100 text-gray-500' },
]

const maturityLevels: MaturityLevel[] = [0, 1, 2, 3, 4, 5]

export function SafeguardCard({ safeguardAssessment, onUpdate, onRequestAI }: SafeguardCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [notes, setNotes] = useState(safeguardAssessment.notes ?? '')
  const [isSaving, setIsSaving] = useState(false)

  const { safeguard, status, maturityLevel } = safeguardAssessment

  async function handleStatusChange(newStatus: string) {
    setIsSaving(true)
    try {
      await onUpdate({ status: newStatus as SafeguardStatus })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleMaturityChange(level: string) {
    setIsSaving(true)
    try {
      await onUpdate({ maturityLevel: parseInt(level) as MaturityLevel })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleNotesSave() {
    setIsSaving(true)
    try {
      await onUpdate({ notes })
    } finally {
      setIsSaving(false)
    }
  }

  const currentStatus = statusOptions.find((s) => s.value === status)

  return (
    <Card className={cn('transition-all', status === 'implemented' && 'border-green-200')}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="flex flex-col items-center gap-1">
              <span className="font-mono text-sm font-bold text-primary shrink-0">
                {safeguard.id}
              </span>
              <Badge variant="outline" className="text-xs font-mono">{safeguard.implementationGroup}</Badge>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm leading-tight">{safeguard.title}</h3>
              {expanded && (
                <p className="text-sm text-muted-foreground mt-1">{safeguard.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant="outline"
              className={cn('text-xs', currentStatus?.color)}
            >
              {currentStatus?.label}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-4 pt-0">
          <div className="grid grid-cols-2 gap-4">
            {/* Status */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Implementation Status
              </label>
              <Select value={status} onValueChange={handleStatusChange} disabled={isSaving}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Maturity */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Maturity Level
              </label>
              <Select
                value={String(maturityLevel)}
                onValueChange={handleMaturityChange}
                disabled={isSaving}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {maturityLevels.map((level) => (
                    <SelectItem key={level} value={String(level)}>
                      {level} — {getMaturityLabel(level)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Implementation Notes
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document current state, planned actions, exceptions..."
              className="text-sm min-h-[80px]"
            />
            <div className="flex justify-end mt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleNotesSave}
                disabled={isSaving}
                className="h-7 text-xs"
              >
                {isSaving ? 'Saving...' : 'Save Notes'}
              </Button>
            </div>
          </div>

          {/* Evidence & AI */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2 text-xs">
              <Paperclip className="h-3.5 w-3.5" />
              Add Evidence ({safeguardAssessment.evidence.length})
            </Button>
            {safeguardAssessment.dueDate && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Due: {new Date(safeguardAssessment.dueDate).toLocaleDateString()}
              </div>
            )}
            {onRequestAI && (
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-xs ml-auto"
                onClick={onRequestAI}
              >
                <Bot className="h-3.5 w-3.5" />
                AI Recommendation
              </Button>
            )}
          </div>

          {/* AI Recommendation if available */}
          {safeguardAssessment.aiRecommendation && (
            <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 border border-blue-200 dark:border-blue-900">
              <div className="flex items-center gap-2 mb-2">
                <Bot className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-700 dark:text-blue-400">
                  AI Recommendation
                </span>
                <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                  {safeguardAssessment.aiRecommendation.priority} priority
                </Badge>
              </div>
              <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
                {safeguardAssessment.aiRecommendation.content}
              </p>
              <p className="text-xs text-blue-500 mt-2">
                Estimated effort: {safeguardAssessment.aiRecommendation.estimatedEffort}
              </p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
