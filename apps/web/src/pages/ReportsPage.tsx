import { useState } from 'react'
import { FileBarChart, FileText, Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'

const DEMO_ASSESSMENTS = [
  { id: 'assess-1', name: 'Q1 2026 CIS Assessment' },
  { id: 'assess-2', name: 'Q4 2025 CIS Assessment' },
  { id: 'assess-3', name: 'Initial Baseline Assessment' },
]

const reports = [
  {
    id: 'executive',
    title: 'Executive Report',
    description:
      'High-level compliance overview designed for leadership and board presentations. Includes overall score, trend analysis, top risks, and strategic recommendations.',
    icon: FileBarChart,
  },
  {
    id: 'detailed',
    title: 'Detailed Compliance Report',
    description:
      'Comprehensive control-by-control analysis with safeguard status, maturity levels, gap analysis, evidence summary, and remediation roadmap.',
    icon: FileText,
  },
  {
    id: 'auditor',
    title: 'Auditor Export',
    description:
      'Structured export suitable for external auditors and regulators. Contains all assessment data, evidence references, and policy mappings in a standardised format.',
    icon: Download,
  },
]

export default function ReportsPage() {
  const [selectedAssessment, setSelectedAssessment] = useState<string>('')
  const [generating, setGenerating] = useState<string | null>(null)

  async function handleGenerate(reportId: string) {
    if (!selectedAssessment) return
    setGenerating(reportId)
    // Simulate report generation
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setGenerating(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted-foreground">Generate compliance reports and auditor exports</p>
      </div>

      <div className="max-w-sm space-y-2">
        <Label>Select Assessment</Label>
        <Select value={selectedAssessment} onValueChange={setSelectedAssessment}>
          <SelectTrigger>
            <SelectValue placeholder="Choose an assessment..." />
          </SelectTrigger>
          <SelectContent>
            {DEMO_ASSESSMENTS.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {reports.map((report) => (
          <Card key={report.id} className="flex flex-col">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                  <report.icon className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-lg">{report.title}</CardTitle>
              </div>
              <CardDescription className="leading-relaxed">
                {report.description}
              </CardDescription>
            </CardHeader>
            <CardFooter className="mt-auto">
              <Button
                className="w-full gap-2"
                disabled={!selectedAssessment || generating === report.id}
                onClick={() => handleGenerate(report.id)}
              >
                {generating === report.id ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Generate
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
