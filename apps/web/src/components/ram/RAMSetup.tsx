import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useRAMStore } from '@/stores/ram'

export function RAMSetup() {
  const { assessment, updateEnterpriseParams } = useRAMStore()

  if (!assessment) return null

  const { enterpriseName, scope, lastCompleted, implementationGroup } =
    assessment.enterpriseParams

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Enterprise Setup</CardTitle>
        <CardDescription>
          Provide basic information about the enterprise and the scope of this risk assessment.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="enterprise-name">Enterprise Name</Label>
          <Input
            id="enterprise-name"
            placeholder="Enter the name of the enterprise"
            value={enterpriseName}
            onChange={(e) => updateEnterpriseParams({ enterpriseName: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="scope">Scope</Label>
          <Textarea
            id="scope"
            placeholder="Describe the scope of this risk assessment (e.g. systems, business units, or processes being evaluated)"
            rows={4}
            value={scope}
            onChange={(e) => updateEnterpriseParams({ scope: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="last-completed">Last Completed Date</Label>
          <Input
            id="last-completed"
            type="date"
            value={lastCompleted}
            onChange={(e) => updateEnterpriseParams({ lastCompleted: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            The date the previous risk assessment was completed, or today's date for a first
            assessment.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Implementation Group</Label>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-sm px-3 py-1">
              {implementationGroup}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {implementationGroup === 'IG1' && 'Essential Cyber Hygiene'}
              {implementationGroup === 'IG2' && 'Extended Coverage'}
              {implementationGroup === 'IG3' && 'Comprehensive'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            The implementation group was selected when the assessment was created. To change it,
            start a new assessment from the RAM landing page.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
