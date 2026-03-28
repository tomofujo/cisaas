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
import { cn, getMaturityLabel } from '@/lib/utils'
import { useAssessment } from '@/hooks/useAssessment'
import type {
  CISControl,
  CISSafeguard,
  SafeguardAssessment,
  SafeguardStatus,
  ImplementationGroup,
} from '@/types'

interface AssessmentWorkspaceProps {
  assessmentId: string
}

// Demo CIS Controls structure for the left panel
const CIS_CONTROLS: { id: number; title: string; safeguards: { id: string; title: string; ig: ImplementationGroup }[] }[] = [
  {
    id: 1, title: 'Inventory and Control of Enterprise Assets',
    safeguards: [
      { id: '1.1', title: 'Establish and Maintain Detailed Enterprise Asset Inventory', ig: 'IG1' },
      { id: '1.2', title: 'Address Unauthorized Assets', ig: 'IG1' },
      { id: '1.3', title: 'Utilize an Active Discovery Tool', ig: 'IG2' },
      { id: '1.4', title: 'Use Dynamic Host Configuration Protocol (DHCP) Logging', ig: 'IG2' },
    ],
  },
  {
    id: 2, title: 'Inventory and Control of Software Assets',
    safeguards: [
      { id: '2.1', title: 'Establish and Maintain a Software Inventory', ig: 'IG1' },
      { id: '2.2', title: 'Ensure Authorized Software is Currently Supported', ig: 'IG1' },
      { id: '2.3', title: 'Address Unauthorized Software', ig: 'IG1' },
      { id: '2.4', title: 'Utilize Automated Software Inventory Tools', ig: 'IG2' },
      { id: '2.5', title: 'Allowlist Authorized Software', ig: 'IG2' },
    ],
  },
  {
    id: 3, title: 'Data Protection',
    safeguards: [
      { id: '3.1', title: 'Establish and Maintain a Data Management Process', ig: 'IG1' },
      { id: '3.2', title: 'Establish and Maintain a Data Inventory', ig: 'IG1' },
      { id: '3.3', title: 'Configure Data Access Control Lists', ig: 'IG1' },
    ],
  },
  {
    id: 4, title: 'Secure Configuration',
    safeguards: [
      { id: '4.1', title: 'Establish and Maintain a Secure Configuration Process', ig: 'IG1' },
      { id: '4.2', title: 'Establish and Maintain a Secure Configuration Process for Network Infrastructure', ig: 'IG1' },
    ],
  },
  {
    id: 5, title: 'Account Management',
    safeguards: [
      { id: '5.1', title: 'Establish and Maintain an Inventory of Accounts', ig: 'IG1' },
      { id: '5.2', title: 'Use Unique Passwords', ig: 'IG1' },
      { id: '5.3', title: 'Disable Dormant Accounts', ig: 'IG1' },
    ],
  },
  { id: 6, title: 'Access Control Management', safeguards: [{ id: '6.1', title: 'Establish an Access Granting Process', ig: 'IG1' }, { id: '6.2', title: 'Establish an Access Revoking Process', ig: 'IG1' }] },
  { id: 7, title: 'Continuous Vulnerability Management', safeguards: [{ id: '7.1', title: 'Establish and Maintain a Vulnerability Management Process', ig: 'IG1' }] },
  { id: 8, title: 'Audit Log Management', safeguards: [{ id: '8.1', title: 'Establish and Maintain an Audit Log Management Process', ig: 'IG1' }] },
  { id: 9, title: 'Email and Web Browser Protections', safeguards: [{ id: '9.1', title: 'Ensure Use of Only Fully Supported Browsers and Email Clients', ig: 'IG1' }] },
  { id: 10, title: 'Malware Defenses', safeguards: [{ id: '10.1', title: 'Deploy and Maintain Anti-Malware Software', ig: 'IG1' }] },
  { id: 11, title: 'Data Recovery', safeguards: [{ id: '11.1', title: 'Establish and Maintain a Data Recovery Process', ig: 'IG1' }] },
  { id: 12, title: 'Network Infrastructure Management', safeguards: [{ id: '12.1', title: 'Ensure Network Infrastructure is Up-to-Date', ig: 'IG1' }] },
  { id: 13, title: 'Network Monitoring and Defense', safeguards: [{ id: '13.1', title: 'Centralize Security Event Alerting', ig: 'IG2' }] },
  { id: 14, title: 'Security Awareness Training', safeguards: [{ id: '14.1', title: 'Establish and Maintain a Security Awareness Program', ig: 'IG1' }] },
  { id: 15, title: 'Service Provider Management', safeguards: [{ id: '15.1', title: 'Establish and Maintain an Inventory of Service Providers', ig: 'IG1' }] },
  { id: 16, title: 'Application Software Security', safeguards: [{ id: '16.1', title: 'Establish and Maintain a Secure Application Development Process', ig: 'IG2' }] },
  { id: 17, title: 'Incident Response Management', safeguards: [{ id: '17.1', title: 'Designate Personnel to Manage Incident Handling', ig: 'IG1' }] },
  { id: 18, title: 'Penetration Testing', safeguards: [{ id: '18.1', title: 'Establish and Maintain a Penetration Testing Program', ig: 'IG2' }] },
]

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
    CIS_CONTROLS.forEach((control) => {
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
          {CIS_CONTROLS.map((control) => {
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
            safeguardAssessment={{ ...selectedAssessment, safeguard: { ...selectedAssessment.safeguard, title: CIS_CONTROLS.flatMap(c => c.safeguards).find(s => s.id === selectedSafeguard)?.title ?? selectedAssessment.safeguard.title } }}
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
