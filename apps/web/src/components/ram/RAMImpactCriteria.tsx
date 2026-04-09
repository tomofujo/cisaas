import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useRAMStore } from '@/stores/ram'
import { IMPACT_CATEGORY_LABELS } from '@/lib/ram-data'
import type { ImpactCriteria } from '@/types/ram'

const CATEGORIES: (keyof ImpactCriteria)[] = [
  'mission',
  'operationalObjectives',
  'financialObjectives',
  'obligations',
]

export function RAMImpactCriteria() {
  const { assessment, updateImpactCriteriaDescription } = useRAMStore()

  if (!assessment) return null

  const isIG1 = assessment.enterpriseParams.implementationGroup === 'IG1'
  const { impactCriteria } = assessment

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Impact Criteria</CardTitle>
        <CardDescription>
          {isIG1
            ? 'Review the default impact criteria descriptions. These define the severity levels used to score risk impacts across your assessment.'
            : 'Customise the impact criteria descriptions for your enterprise. Each category has five severity levels that define how impacts are measured.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="mission">
          <TabsList className="grid w-full grid-cols-4">
            {CATEGORIES.map((cat) => (
              <TabsTrigger key={cat} value={cat} className="text-xs sm:text-sm">
                {IMPACT_CATEGORY_LABELS[cat]}
              </TabsTrigger>
            ))}
          </TabsList>

          {CATEGORIES.map((category) => (
            <TabsContent key={category} value={category} className="mt-6 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-base font-semibold">{IMPACT_CATEGORY_LABELS[category]}</h3>
                {category === 'financialObjectives' && (
                  <Badge variant="outline" className="text-xs">Optional</Badge>
                )}
              </div>

              <div className="space-y-4">
                {impactCriteria[category].map((level) => (
                  <div key={level.level} className="space-y-1.5">
                    <Label className="flex items-center gap-2 text-sm">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {level.level}
                      </span>
                      {level.label}
                    </Label>
                    <Textarea
                      value={level.description}
                      onChange={(e) =>
                        updateImpactCriteriaDescription(category, level.level, e.target.value)
                      }
                      placeholder={`Describe what a "${level.label}" impact looks like for ${IMPACT_CATEGORY_LABELS[category]}...`}
                      rows={2}
                      readOnly={isIG1}
                      className={isIG1 ? 'bg-muted cursor-default' : ''}
                    />
                  </div>
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  )
}
