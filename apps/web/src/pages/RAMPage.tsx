import { useNavigate } from 'react-router-dom'
import { Plus, FileDown, Upload, Shield, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useRAMStore } from '@/stores/ram'
import { cn, formatDate } from '@/lib/utils'

const IG_OPTIONS = [
  {
    ig: 'IG1' as const,
    title: 'IG1 - Essential Cyber Hygiene',
    description:
      'Approximately 56 safeguards with a simplified workflow. Best suited for small organisations with limited IT resources seeking foundational cyber hygiene.',
    safeguards: '~56 safeguards',
    workflow: 'Simplified workflow',
  },
  {
    ig: 'IG2' as const,
    title: 'IG2 - Extended Coverage',
    description:
      'Approximately 130 safeguards with the full workflow including Impact Criteria Survey. Designed for organisations with moderate IT complexity managing sensitive data.',
    safeguards: '~130 safeguards',
    workflow: 'Full workflow with Impact Criteria Survey',
  },
  {
    ig: 'IG3' as const,
    title: 'IG3 - Comprehensive',
    description:
      'Approximately 155 safeguards with the full workflow. Intended for organisations with significant security programmes subject to regulatory oversight.',
    safeguards: '~155 safeguards',
    workflow: 'Full workflow',
  },
] as const

export default function RAMPage() {
  const navigate = useNavigate()
  const { createAssessment, loadAssessment, listSavedAssessments, deleteAssessment, importFromJSON } = useRAMStore()
  const savedAssessments = listSavedAssessments()

  function handleNew(ig: 'IG1' | 'IG2' | 'IG3') {
    createAssessment({
      enterpriseName: '',
      scope: '',
      lastCompleted: new Date().toISOString().split('T')[0],
      implementationGroup: ig,
    })
    navigate('/ram/wizard')
  }

  function handleLoad(id: string) {
    loadAssessment(id)
    navigate('/ram/wizard')
  }

  function handleDelete(id: string) {
    if (window.confirm('Are you sure you want to delete this assessment?')) {
      deleteAssessment(id)
    }
  }

  function handleImport() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (ev) => {
          importFromJSON(ev.target?.result as string)
          navigate('/ram/wizard')
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <Shield className="h-7 w-7 text-primary" />
          <h1 className="text-2xl font-bold">CIS RAM v2.2 Risk Assessment</h1>
        </div>
        <p className="text-muted-foreground">
          Risk Assessment Method aligned to CIS Controls v8.1
        </p>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Start a New Assessment</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {IG_OPTIONS.map(({ ig, title, description, safeguards, workflow }) => (
            <Card key={ig} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">{title}</CardTitle>
                  <Badge variant="outline">{ig}</Badge>
                </div>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col flex-1">
                <div className="space-y-2 text-sm text-muted-foreground mb-6">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">Safeguards:</span>
                    {safeguards}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">Workflow:</span>
                    {workflow}
                  </div>
                </div>
                <div className="mt-auto">
                  <Button onClick={() => handleNew(ig)} className="w-full gap-2">
                    <Plus className="h-4 w-4" />
                    Start New Assessment
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Saved Assessments</h2>
          <Button variant="outline" onClick={handleImport} className="gap-2">
            <Upload className="h-4 w-4" />
            Import JSON
          </Button>
        </div>

        {savedAssessments.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileDown className="h-10 w-10 text-muted-foreground mb-3" />
              <h3 className="text-base font-semibold mb-1">No saved assessments</h3>
              <p className="text-sm text-muted-foreground">
                Start a new assessment above or import an existing one.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedAssessments.map((saved) => (
              <Card key={saved.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base font-semibold leading-tight">
                      {saved.name || 'Untitled Assessment'}
                    </CardTitle>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {saved.ig}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div>
                      <span className="font-medium">Last modified:</span>{' '}
                      {formatDate(saved.updatedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1 gap-1"
                      onClick={() => handleLoad(saved.id)}
                    >
                      Continue
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-9 w-9 shrink-0"
                      onClick={() => handleDelete(saved.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
