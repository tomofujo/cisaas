import { useState, useEffect } from 'react'
import { ComplianceScoreRing } from '@/components/dashboard/ComplianceScoreRing'
import { ControlsHeatmap } from '@/components/dashboard/ControlsHeatmap'
import { TrendChart } from '@/components/dashboard/TrendChart'
import { GapSummaryCards } from '@/components/dashboard/GapSummaryCards'
import { ActivityFeed } from '@/components/dashboard/ActivityFeed'
import { useOrganisation } from '@/hooks/useOrganisation'
import type { ComplianceScore, ComplianceTrend, GapAnalysis } from '@/types'

// Demo data for initial render
const DEMO_CONTROL_SCORES: ComplianceScore[] = [
  { controlId: 1, controlTitle: 'Inventory and Control of Enterprise Assets', score: 75, implementedCount: 3, totalCount: 4, maturityLevel: 3 },
  { controlId: 2, controlTitle: 'Inventory and Control of Software Assets', score: 60, implementedCount: 3, totalCount: 5, maturityLevel: 2 },
  { controlId: 3, controlTitle: 'Data Protection', score: 45, implementedCount: 3, totalCount: 6, maturityLevel: 2 },
  { controlId: 4, controlTitle: 'Secure Configuration', score: 55, implementedCount: 4, totalCount: 7, maturityLevel: 2 },
  { controlId: 5, controlTitle: 'Account Management', score: 80, implementedCount: 4, totalCount: 5, maturityLevel: 3 },
  { controlId: 6, controlTitle: 'Access Control Management', score: 70, implementedCount: 5, totalCount: 7, maturityLevel: 3 },
  { controlId: 7, controlTitle: 'Continuous Vulnerability Management', score: 40, implementedCount: 3, totalCount: 7, maturityLevel: 1 },
  { controlId: 8, controlTitle: 'Audit Log Management', score: 65, implementedCount: 5, totalCount: 8, maturityLevel: 2 },
  { controlId: 9, controlTitle: 'Email and Web Browser Protections', score: 85, implementedCount: 5, totalCount: 6, maturityLevel: 3 },
  { controlId: 10, controlTitle: 'Malware Defenses', score: 90, implementedCount: 4, totalCount: 4, maturityLevel: 4 },
  { controlId: 11, controlTitle: 'Data Recovery', score: 50, implementedCount: 2, totalCount: 4, maturityLevel: 2 },
  { controlId: 12, controlTitle: 'Network Infrastructure Management', score: 35, implementedCount: 2, totalCount: 6, maturityLevel: 1 },
  { controlId: 13, controlTitle: 'Network Monitoring and Defense', score: 30, implementedCount: 2, totalCount: 7, maturityLevel: 1 },
  { controlId: 14, controlTitle: 'Security Awareness and Skills Training', score: 70, implementedCount: 5, totalCount: 7, maturityLevel: 3 },
  { controlId: 15, controlTitle: 'Service Provider Management', score: 55, implementedCount: 3, totalCount: 5, maturityLevel: 2 },
  { controlId: 16, controlTitle: 'Application Software Security', score: 25, implementedCount: 2, totalCount: 8, maturityLevel: 1 },
  { controlId: 17, controlTitle: 'Incident Response Management', score: 60, implementedCount: 4, totalCount: 7, maturityLevel: 2 },
  { controlId: 18, controlTitle: 'Penetration Testing', score: 20, implementedCount: 1, totalCount: 5, maturityLevel: 1 },
]

const DEMO_TRENDS: ComplianceTrend[] = [
  { date: '2025-10-01', overallScore: 38, ig1Score: 52, ig2Score: 30, ig3Score: 15 },
  { date: '2025-11-01', overallScore: 44, ig1Score: 58, ig2Score: 36, ig3Score: 18 },
  { date: '2025-12-01', overallScore: 48, ig1Score: 62, ig2Score: 40, ig3Score: 20 },
  { date: '2026-01-01', overallScore: 53, ig1Score: 68, ig2Score: 45, ig3Score: 22 },
  { date: '2026-02-01', overallScore: 56, ig1Score: 72, ig2Score: 48, ig3Score: 25 },
  { date: '2026-03-01', overallScore: 58, ig1Score: 75, ig2Score: 50, ig3Score: 28 },
]

const DEMO_GAPS: GapAnalysis[] = [
  { safeguardId: '16.4', safeguardTitle: 'Establish and Manage an Inventory of Third-Party Software Components', controlId: 16, currentMaturity: 0, targetMaturity: 3, gap: 3, priority: 'critical', estimatedEffort: '2-4 weeks' },
  { safeguardId: '18.2', safeguardTitle: 'Perform Periodic External Penetration Tests', controlId: 18, currentMaturity: 0, targetMaturity: 3, gap: 3, priority: 'critical', estimatedEffort: '1-2 weeks' },
  { safeguardId: '13.3', safeguardTitle: 'Deploy a Network Intrusion Detection System', controlId: 13, currentMaturity: 1, targetMaturity: 3, gap: 2, priority: 'high', estimatedEffort: '3-5 weeks' },
  { safeguardId: '12.4', safeguardTitle: 'Establish and Maintain Architecture Diagrams', controlId: 12, currentMaturity: 1, targetMaturity: 3, gap: 2, priority: 'high', estimatedEffort: '1-2 weeks' },
  { safeguardId: '7.5', safeguardTitle: 'Perform Automated Vulnerability Scans of Internal Assets', controlId: 7, currentMaturity: 1, targetMaturity: 3, gap: 2, priority: 'high', estimatedEffort: '2-3 weeks' },
]

const DEMO_ACTIVITIES = [
  { id: '1', type: 'assessment_update', description: 'updated safeguard 5.3 to Implemented', userId: 'user-1', userName: 'Alex Chen', createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString() },
  { id: '2', type: 'document_approved', description: 'approved the Acceptable Use Policy', userId: 'user-2', userName: 'Sarah Kim', createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString() },
  { id: '3', type: 'task_assigned', description: 'assigned "Deploy SIEM agents" to Network team', userId: 'user-1', userName: 'Alex Chen', createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString() },
  { id: '4', type: 'evidence_uploaded', description: 'uploaded firewall config export for CIS 12.1', userId: 'user-3', userName: 'Jordan Patel', createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString() },
  { id: '5', type: 'comment', description: 'commented on Incident Response Plan', userId: 'user-2', userName: 'Sarah Kim', createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString() },
]

export default function DashboardPage() {
  const { currentOrg } = useOrganisation()
  const [controlScores] = useState<ComplianceScore[]>(DEMO_CONTROL_SCORES)
  const [trends] = useState<ComplianceTrend[]>(DEMO_TRENDS)
  const [gaps] = useState<GapAnalysis[]>(DEMO_GAPS)

  const totalImplemented = controlScores.reduce((sum, c) => sum + c.implementedCount, 0)
  const totalSafeguards = controlScores.reduce((sum, c) => sum + c.totalCount, 0)
  const overallScore = totalSafeguards > 0 ? Math.round((totalImplemented / totalSafeguards) * 100) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          {currentOrg?.name ?? 'Your Organisation'} - CIS Controls v8.1 compliance overview
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ComplianceScoreRing
          score={overallScore}
          implementedCount={totalImplemented}
          totalCount={totalSafeguards}
          implementationGroup={currentOrg?.implementationGroup ?? 'IG2'}
        />
        <TrendChart data={trends} />
      </div>

      <ControlsHeatmap controlScores={controlScores} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GapSummaryCards gaps={gaps} />
        <ActivityFeed activities={DEMO_ACTIVITIES} />
      </div>
    </div>
  )
}
