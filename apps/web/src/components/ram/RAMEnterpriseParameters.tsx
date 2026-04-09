import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRAMStore } from '@/stores/ram'
import {
  EXPECTANCY_CRITERIA,
  MATURITY_DEFINITIONS,
  IMPACT_LEVEL_LABELS,
  IMPACT_CATEGORY_LABELS,
  ASSET_CLASSES,
} from '@/lib/ram-data'
import type { RAMAssetClass, ImpactLevel, ImpactCriteria } from '@/types/ram'

const IMPACT_CATEGORIES: (keyof ImpactCriteria)[] = [
  'mission',
  'operationalObjectives',
  'financialObjectives',
  'obligations',
]

export function RAMEnterpriseParameters() {
  const { assessment, setAcceptableRiskThreshold, updateInherentRisk } = useRAMStore()

  if (!assessment) return null

  const isIG1 = assessment.enterpriseParams.implementationGroup === 'IG1'

  return (
    <div className="space-y-6">
      {/* Impact Criteria Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Impact Criteria Summary</CardTitle>
          <CardDescription>Review your impact criteria definitions across all categories.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Level</th>
                  {IMPACT_CATEGORIES.map((cat) => (
                    <th key={cat} className="text-left py-2 px-2 font-medium text-muted-foreground min-w-[180px]">
                      {IMPACT_CATEGORY_LABELS[cat]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {([1, 2, 3, 4, 5] as ImpactLevel[]).map((level) => (
                  <tr key={level} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium whitespace-nowrap">
                      {level}. {IMPACT_LEVEL_LABELS[level]}
                    </td>
                    {IMPACT_CATEGORIES.map((cat) => {
                      const entry = assessment.impactCriteria[cat].find((l) => l.level === level)
                      return (
                        <td key={cat} className="py-2 px-2 text-xs text-muted-foreground">
                          {entry?.description || <span className="italic">Not defined</span>}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Expectancy Criteria (fixed, review only) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Expectancy Criteria</CardTitle>
          <CardDescription>Fixed scale — the likelihood that a threat will occur given the safeguard's maturity. These values are not editable.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground w-16">Score</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground w-40">Label</th>
                  <th className="text-left py-2 font-medium text-muted-foreground">Meaning</th>
                </tr>
              </thead>
              <tbody>
                {EXPECTANCY_CRITERIA.map((ec) => (
                  <tr key={ec.score} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-mono font-bold">{ec.score}</td>
                    <td className="py-2 pr-4 font-medium">{ec.label}</td>
                    <td className="py-2 text-muted-foreground">{ec.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Maturity Definitions (reference) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Maturity Score Definitions</CardTitle>
          <CardDescription>Reference for scoring safeguard maturity in the risk register.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground w-16">Score</th>
                  <th className="text-left py-2 pr-4 font-medium text-muted-foreground w-40">Label</th>
                  <th className="text-left py-2 font-medium text-muted-foreground">Definition</th>
                </tr>
              </thead>
              <tbody>
                {MATURITY_DEFINITIONS.map((md) => (
                  <tr key={md.score} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-mono font-bold">{md.score}</td>
                    <td className="py-2 pr-4 font-medium">{md.label}</td>
                    <td className="py-2 text-muted-foreground">{md.definition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Risk Acceptance Criteria */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Risk Acceptance Criteria</CardTitle>
          <CardDescription>
            Set the risk score threshold at which your enterprise would begin investing in risk reduction.
            Leave at 0 to use default thresholds.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-w-sm space-y-2">
            <Label htmlFor="risk-threshold">Acceptable Risk Threshold</Label>
            <Input
              id="risk-threshold"
              type="number"
              min={0}
              max={25}
              value={assessment.acceptableRiskThreshold}
              onChange={(e) => setAcceptableRiskThreshold(Number(e.target.value))}
            />
            <p className="text-xs text-muted-foreground">
              Risk scores at or above this value will be flagged as requiring treatment.
              Risk Score = Expectancy (1-5) x Max Impact (1-5), so the range is 1-25.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Inherent Risk Criteria (IG2/IG3 only) */}
      {!isIG1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Inherent Risk Criteria</CardTitle>
            <CardDescription>
              For each asset class, set the maximum possible impact per category. These bound the impact scores available in the risk register.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Asset Class</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Mission</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Operational</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Financial</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">Obligations</th>
                  </tr>
                </thead>
                <tbody>
                  {assessment.inherentRisk.map((entry) => (
                    <tr key={entry.assetClass} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium">{entry.assetClass}</td>
                      {(['missionImpact', 'operationalImpact', 'financialImpact', 'obligationsImpact'] as const).map(
                        (field) => (
                          <td key={field} className="py-2 px-2">
                            <Select
                              value={String(entry[field] ?? '')}
                              onValueChange={(val) =>
                                updateInherentRisk(entry.assetClass, {
                                  [field]: val ? (Number(val) as ImpactLevel) : null,
                                })
                              }
                            >
                              <SelectTrigger className="w-20 mx-auto">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {([1, 2, 3, 4, 5] as ImpactLevel[]).map((v) => (
                                  <SelectItem key={v} value={String(v)}>
                                    {v}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                        )
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
