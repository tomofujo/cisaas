import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardCheck, FileText, KanbanSquare, Shield, Plus } from 'lucide-react'
import { ComplianceScoreRing } from '@/components/dashboard/ComplianceScoreRing'
import { ControlsHeatmap } from '@/components/dashboard/ControlsHeatmap'
import { TrendChart } from '@/components/dashboard/TrendChart'
import { GapSummaryCards } from '@/components/dashboard/GapSummaryCards'
import { ActivityFeed } from '@/components/dashboard/ActivityFeed'
import { useOrganisation } from '@/hooks/useOrganisation'
import { useAuthStore } from '@/stores/auth'
import { assessmentApi } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { ComplianceScore, ComplianceTrend, GapAnalysis } from '@/types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { currentOrg } = useOrganisation()
  const user = useAuthStore((s) => s.user)
  const [controlScores, setControlScores] = useState<ComplianceScore[]>([])
  const [trends, setTrends] = useState<ComplianceTrend[]>([])
  const [gaps, setGaps] = useState<GapAnalysis[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboardData() {
      if (!user?.organisationId) {
        setIsLoading(false)
        return
      }
      try {
        const [trendData] = await Promise.allSettled([
          assessmentApi.getTrends(user.organisationId),
        ])
        if (trendData.status === 'fulfilled') setTrends(trendData.value)
      } catch {
        // API endpoints may not be fully implemented yet
      } finally {
        setIsLoading(false)
      }
    }
    fetchDashboardData()
  }, [user?.organisationId])

  const totalImplemented = controlScores.reduce((sum, c) => sum + c.implementedCount, 0)
  const totalSafeguards = controlScores.reduce((sum, c) => sum + c.totalCount, 0)
  const overallScore = totalSafeguards > 0 ? Math.round((totalImplemented / totalSafeguards) * 100) : 0

  const hasData = controlScores.length > 0 || trends.length > 0 || gaps.length > 0

  if (!isLoading && !hasData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            {currentOrg?.name ?? 'Your Organisation'} - CIS Controls v8.1 compliance overview
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Welcome to CISForge</CardTitle>
            <CardDescription>
              Get started by completing your first compliance assessment. Your dashboard will populate with real data as you progress.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col items-center text-center p-6 rounded-lg border border-dashed">
                <ClipboardCheck className="h-10 w-10 text-primary mb-3" />
                <h3 className="font-semibold mb-1">1. Create an Assessment</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Start a CIS Controls assessment to evaluate your current security posture against the 153 safeguards.
                </p>
                <Button onClick={() => navigate('/assessments')} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  New Assessment
                </Button>
              </div>
              <div className="flex flex-col items-center text-center p-6 rounded-lg border border-dashed">
                <FileText className="h-10 w-10 text-primary mb-3" />
                <h3 className="font-semibold mb-1">2. Generate Documents</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Create policies, procedures, and standards aligned to CIS Controls using AI-assisted generation.
                </p>
                <Button onClick={() => navigate('/documents')} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Document
                </Button>
              </div>
              <div className="flex flex-col items-center text-center p-6 rounded-lg border border-dashed">
                <Shield className="h-10 w-10 text-primary mb-3" />
                <h3 className="font-semibold mb-1">3. Risk Assessment</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Run a CIS RAM v2.2 risk assessment to quantify and prioritise your security risks.
                </p>
                <Button onClick={() => navigate('/ram')} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Start RAM
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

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
        <ActivityFeed activities={[]} />
      </div>
    </div>
  )
}
