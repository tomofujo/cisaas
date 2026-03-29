import { useState, useEffect } from 'react'
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { SafeguardCard } from './SafeguardCard'
import { cn } from '@/lib/utils'
import { CIS_CONTROLS_DATA } from '@/lib/cis-controls-data'
import type {
  SafeguardAssessment,
  SafeguardStatus,
} from '@/types'

interface AssessmentWorkspaceProps {
  assessmentId: string
}

// Demo safeguard assessment data
function createDemoAssessment(safeguardId: string): SafeguardAssessment {
  const statuses: SafeguardStatus[] = ['not_started', 'in_progress', 'implemented', 'not_applicable']
  const randomStatus = statuses[Math.floor(Math.random() * 3)] // weighted towards first 3
  return {
    id: `sa-${safeguardId}`,
    assessmentId: 'assess-1',
    safeguardId,
    safeguard: {
      id: safeguardId,
      controlId: parseInt(safeguardId.split('.')[0]),
      title: '',
      description: 'Safeguard description placeholder for assessment workspace.',
      implementationGroup: 'IG1',
      assetType: 'Devices',
      securityFunction: 'identify',
    },
    status: randomStatus,
    maturityLevel: randomStatus === 'implemented' ? 3 : randomStatus === 'in_progress' ? 1 : 0,
    notes: '',
    evidence: [],
    updatedAt: new Date().toISOString(),
  }
}

export function AssessmentWorkspace({ assessmentId }: AssessmentWorkspaceProps) {
  const [expandedControls, setExpandedControls] = useState<Set<number>>(new Set([1]))
  const [selectedSafeguard, setSelectedSafeguard] = useState<string | null>('1.1')
  const [safeguardAssessments, setSafeguardAssessments] = useState<Map<string, SafeguardAssessment>>(() => {
    const map = new Map<string, SafeguardAssessment>()
    CIS_CONTROLS_DATA.forEach((control) => {
      control.safeguards.forEach((sg) => {
        const demo = createDemoAssessment(sg.id)
        demo.safeguard.title = sg.title
        map.set(sg.id, demo)
      })
    })
    return map
  })

  function toggleControl(id: number) {
    setExpandedControls((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleUpdateSafeguard(safeguardId: string, data: Partial<SafeguardAssessment>) {
    // In production, this would call the API
    setSafeguardAssessments((prev) => {
      const next = new Map(prev)
      const existing = next.get(safeguardId)
      if (existing) {
        next.set(safeguardId, { ...existing, ...data })
      }
      return next
    })
  }

  const selectedAssessment = selectedSafeguard ? safeguardAssessments.get(selectedSafeguard) : null

  const statusColors: Record<SafeguardStatus, string> = {
    not_started: 'bg-gray-300',
    in_progress: 'bg-blue-500',
    implemented: 'bg-green-500',
    not_applicable: 'bg-gray-200',
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-10rem)]">
      {/* Left Panel: Controls list */}
      <div className="w-80 shrink-0 overflow-y-auto border rounded-lg bg-card">
        <div className="p-4 border-b sticky top-0 bg-card z-10">
          <h2 className="font-semibold text-sm">CIS Controls</h2>
          <p className="text-xs text-muted-foreground">Select a safeguard to assess</p>
        </div>
        <div className="p-2">
          {CIS_CONTROLS_DATA.map((control) => {
            const isExpanded = expandedControls.has(control.id)
            return (
              <div key={control.id} className="mb-1">
                <button
                  className="w-full flex items-center gap-2 px-2 py-2 text-left rounded-md hover:bg-muted/50 transition-colors text-sm"
                  onClick={() => toggleControl(control.id)}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <span className="font-mono text-xs font-bold text-primary w-5">{control.id}</span>
                  <span className="text-xs font-medium truncate">{control.title}</span>
                </button>
                {isExpanded && (
                  <div className="ml-6 space-y-0.5 mt-0.5">
                    {control.safeguards.map((sg) => {
                      const sa = safeguardAssessments.get(sg.id)
                      const isActive = selectedSafeguard === sg.id
                      return (
                        <button
                          key={sg.id}
                          className={cn(
                            'w-full flex items-center gap-2 px-2 py-1.5 text-left rounded-md transition-colors text-xs',
                            isActive
                              ? 'bg-primary/10 text-primary'
                              : 'hover:bg-muted/50 text-foreground'
                          )}
                          onClick={() => setSelectedSafeguard(sg.id)}
                        >
                          <div
                            className={cn(
                              'w-2 h-2 rounded-full shrink-0',
                              sa ? statusColors[sa.status] : 'bg-gray-300'
                            )}
                          />
                          <span className="font-mono font-medium w-6 shrink-0">{sg.id}</span>
                          <span className="truncate">{sg.title}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Right Panel: Safeguard detail */}
      <div className="flex-1 overflow-y-auto">
        {selectedAssessment ? (
          <SafeguardCard
            safeguardAssessment={{ ...selectedAssessment, safeguard: { ...selectedAssessment.safeguard, title: CIS_CONTROLS_DATA.flatMap(c => c.safeguards).find(s => s.id === selectedSafeguard)?.title ?? selectedAssessment.safeguard.title } }}
            onUpdate={(data) => handleUpdateSafeguard(selectedSafeguard!, data)}
            onRequestAI={() => {
              // Would open AI chat panel
            }}
          />
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center h-64">
              <p className="text-muted-foreground">Select a safeguard from the left panel to begin assessment.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
