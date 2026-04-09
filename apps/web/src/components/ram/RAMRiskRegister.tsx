import { useState, useMemo } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useRAMStore } from '@/stores/ram'
import {
  MATURITY_DEFINITIONS,
  IMPACT_LEVEL_LABELS,
  getRiskLevel,
  getRiskLevelColor,
} from '@/lib/ram-data'
import type { ImpactLevel, RAMMaturityScore, RiskRegisterEntry } from '@/types/ram'

export function RAMRiskRegister() {
  const { assessment, updateSafeguardField, updateSafeguardMaturity, updateSafeguardImpact, updateTreatment } =
    useRAMStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [expandedControls, setExpandedControls] = useState<Set<number>>(new Set([1]))
  const [treatmentOpen, setTreatmentOpen] = useState(false)

  if (!assessment) return null

  const { riskRegister, acceptableRiskThreshold } = assessment

  // Group by control
  const grouped = useMemo(() => {
    const map = new Map<number, RiskRegisterEntry[]>()
    for (const entry of riskRegister) {
      const group = map.get(entry.controlId) ?? []
      group.push(entry)
      map.set(entry.controlId, group)
    }
    return map
  }, [riskRegister])

  const selected = selectedId ? riskRegister.find((e) => e.safeguardId === selectedId) : null

  // Progress
  const scored = riskRegister.filter((e) => e.riskScore !== null).length
  const total = riskRegister.length
  const progressPct = total > 0 ? Math.round((scored / total) * 100) : 0

  function toggleControl(id: number) {
    setExpandedControls((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function dotColor(entry: RiskRegisterEntry) {
    if (entry.riskScore === null) return 'bg-gray-300'
    const level = getRiskLevel(entry.riskScore, acceptableRiskThreshold)
    if (level === 'green') return 'bg-green-500'
    if (level === 'yellow') return 'bg-yellow-500'
    return 'bg-red-500'
  }

  // Auto-select first if nothing selected
  if (!selectedId && riskRegister.length > 0) {
    setSelectedId(riskRegister[0].safeguardId)
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-14rem)]">
      {/* Left Panel */}
      <div className="w-72 shrink-0 overflow-y-auto border rounded-lg bg-card">
        <div className="p-3 border-b sticky top-0 bg-card z-10">
          <h2 className="font-semibold text-sm mb-2">Safeguards</h2>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{scored} of {total} scored</span>
              <span>{progressPct}%</span>
            </div>
            <Progress value={progressPct} className="h-1.5" />
          </div>
        </div>
        <div className="p-1.5">
          {Array.from(grouped.entries())
            .sort(([a], [b]) => a - b)
            .map(([controlId, entries]) => {
              const isExpanded = expandedControls.has(controlId)
              return (
                <div key={controlId} className="mb-0.5">
                  <button
                    className="w-full flex items-center gap-1.5 px-2 py-1.5 text-left rounded-md hover:bg-muted/50 text-sm"
                    onClick={() => toggleControl(controlId)}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                    )}
                    <span className="font-mono text-xs font-bold text-primary">{controlId}</span>
                    <span className="text-xs truncate">
                      Control {controlId} ({entries.length})
                    </span>
                  </button>
                  {isExpanded && (
                    <div className="ml-5 space-y-px mt-0.5">
                      {entries.map((e) => (
                        <button
                          key={e.safeguardId}
                          className={cn(
                            'w-full flex items-center gap-1.5 px-2 py-1 text-left rounded text-xs transition-colors',
                            selectedId === e.safeguardId
                              ? 'bg-primary/10 text-primary'
                              : 'hover:bg-muted/50'
                          )}
                          onClick={() => {
                            setSelectedId(e.safeguardId)
                            setTreatmentOpen(false)
                          }}
                        >
                          <div className={cn('w-2 h-2 rounded-full shrink-0', dotColor(e))} />
                          <span className="font-mono font-medium w-7 shrink-0">{e.safeguardId}</span>
                          <span className="truncate">{e.safeguardTitle}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 overflow-y-auto space-y-4">
        {selected ? (
          <>
            {/* Header */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-lg font-bold text-primary">{selected.safeguardId}</span>
                  <Badge variant="outline">{selected.assetClass}</Badge>
                  <Badge variant="outline" className="text-xs">VCDB: {selected.vcdbIndex}</Badge>
                  <Badge variant="outline" className="text-xs">{selected.nistFunction}</Badge>
                  {selected.ig1 && <Badge className="text-xs bg-blue-100 text-blue-800">IG1</Badge>}
                  {selected.ig2 && <Badge className="text-xs bg-purple-100 text-purple-800">IG2</Badge>}
                  {selected.ig3 && <Badge className="text-xs bg-indigo-100 text-indigo-800">IG3</Badge>}
                </div>
                <CardTitle className="text-base mt-1">{selected.safeguardTitle}</CardTitle>
              </CardHeader>
            </Card>

            {/* Risk Analysis */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Risk Analysis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Our Implementation</Label>
                  <Textarea
                    value={selected.ourImplementation}
                    onChange={(e) => updateSafeguardField(selected.safeguardId, 'ourImplementation', e.target.value)}
                    placeholder="Describe how this safeguard is currently implemented..."
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Evidence of Implementation</Label>
                  <Textarea
                    value={selected.evidenceOfImplementation}
                    onChange={(e) => updateSafeguardField(selected.safeguardId, 'evidenceOfImplementation', e.target.value)}
                    placeholder="Where/how can evidence be found..."
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Vulnerabilities (optional)</Label>
                  <Textarea
                    value={selected.vulnerabilities}
                    onChange={(e) => updateSafeguardField(selected.safeguardId, 'vulnerabilities', e.target.value)}
                    placeholder="Known vulnerabilities..."
                    rows={2}
                  />
                </div>

                <Separator />

                {/* Maturity Score */}
                <div className="space-y-2">
                  <Label>Safeguard Maturity Score</Label>
                  <Select
                    value={selected.safeguardMaturityScore?.toString() ?? ''}
                    onValueChange={(val) =>
                      updateSafeguardMaturity(selected.safeguardId, Number(val) as RAMMaturityScore)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select maturity score (1-5)" />
                    </SelectTrigger>
                    <SelectContent>
                      {MATURITY_DEFINITIONS.map((md) => (
                        <SelectItem key={md.score} value={String(md.score)}>
                          {md.score} - {md.label}: {md.definition}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Auto-calculated expectancy */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">VCDB Index</Label>
                    <div className="font-mono font-bold text-lg">{selected.vcdbIndex}</div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Expectancy Score (auto)</Label>
                    <div className="font-mono font-bold text-lg">
                      {selected.expectancyScore ?? '—'}
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Impact Scores */}
                <div className="grid grid-cols-2 gap-4">
                  {([
                    ['impactMission', 'Impact to Mission'],
                    ['impactOperational', 'Impact to Operational Objectives'],
                    ['impactFinancial', 'Impact to Financial Objectives (optional)'],
                    ['impactObligations', 'Impact to Obligations'],
                  ] as const).map(([field, label]) => (
                    <div key={field} className="space-y-2">
                      <Label className="text-xs">{label}</Label>
                      <Select
                        value={selected[field]?.toString() ?? ''}
                        onValueChange={(val) =>
                          updateSafeguardImpact(
                            selected.safeguardId,
                            field,
                            val ? (Number(val) as ImpactLevel) : null
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="1-5" />
                        </SelectTrigger>
                        <SelectContent>
                          {([1, 2, 3, 4, 5] as ImpactLevel[]).map((v) => (
                            <SelectItem key={v} value={String(v)}>
                              {v} - {IMPACT_LEVEL_LABELS[v]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Risk Score */}
                <div className="flex items-center gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Risk Score (auto)</Label>
                    <div className="font-mono font-bold text-2xl">
                      {selected.riskScore ?? '—'}
                    </div>
                  </div>
                  {selected.riskScore !== null && (
                    <Badge className={cn('text-sm px-3 py-1', getRiskLevelColor(getRiskLevel(selected.riskScore, acceptableRiskThreshold)))}>
                      {getRiskLevel(selected.riskScore, acceptableRiskThreshold).toUpperCase()}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Risk Treatment */}
            <Card>
              <CardHeader className="pb-3 cursor-pointer" onClick={() => setTreatmentOpen(!treatmentOpen)}>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Risk Treatment</CardTitle>
                  {treatmentOpen ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
              {treatmentOpen && (
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Treatment Option</Label>
                    <Select
                      value={selected.treatmentOption}
                      onValueChange={(val) =>
                        updateTreatment(selected.safeguardId, { treatmentOption: val as any })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select treatment option" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Accept">Accept</SelectItem>
                        <SelectItem value="Reduce">Reduce</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {selected.treatmentOption === 'Reduce' && (
                    <>
                      <div className="space-y-2">
                        <Label>Treatment Safeguard</Label>
                        <Input
                          value={selected.treatmentSafeguardId}
                          onChange={(e) =>
                            updateTreatment(selected.safeguardId, { treatmentSafeguardId: e.target.value })
                          }
                          placeholder="e.g. 1.1"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Our Planned Implementation</Label>
                        <Textarea
                          value={selected.plannedImplementation}
                          onChange={(e) =>
                            updateTreatment(selected.safeguardId, { plannedImplementation: e.target.value })
                          }
                          placeholder="How the treatment will be implemented..."
                          rows={2}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Treatment Maturity Score</Label>
                        <Select
                          value={selected.treatmentMaturityScore?.toString() ?? ''}
                          onValueChange={(val) =>
                            updateTreatment(selected.safeguardId, {
                              treatmentMaturityScore: Number(val) as RAMMaturityScore,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select target maturity (1-5)" />
                          </SelectTrigger>
                          <SelectContent>
                            {MATURITY_DEFINITIONS.map((md) => (
                              <SelectItem key={md.score} value={String(md.score)}>
                                {md.score} - {md.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Treatment Impact Scores */}
                      <div className="grid grid-cols-2 gap-4">
                        {([
                          ['treatmentImpactMission', 'Treatment Impact: Mission'],
                          ['treatmentImpactOperational', 'Treatment Impact: Operational'],
                          ['treatmentImpactFinancial', 'Treatment Impact: Financial'],
                          ['treatmentImpactObligations', 'Treatment Impact: Obligations'],
                        ] as const).map(([field, label]) => (
                          <div key={field} className="space-y-2">
                            <Label className="text-xs">{label}</Label>
                            <Select
                              value={selected[field]?.toString() ?? ''}
                              onValueChange={(val) =>
                                updateTreatment(selected.safeguardId, {
                                  [field]: val ? (Number(val) as ImpactLevel) : null,
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="1-5" />
                              </SelectTrigger>
                              <SelectContent>
                                {([1, 2, 3, 4, 5] as ImpactLevel[]).map((v) => (
                                  <SelectItem key={v} value={String(v)}>
                                    {v} - {IMPACT_LEVEL_LABELS[v]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Treatment Risk Score</Label>
                          <div className="font-mono font-bold text-xl">
                            {selected.treatmentRiskScore ?? '—'}
                          </div>
                        </div>
                        {selected.treatmentRiskScore !== null && selected.riskScore !== null && (
                          <Badge
                            className={cn(
                              'text-xs',
                              selected.treatmentRiskScore < selected.riskScore
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            )}
                          >
                            {selected.treatmentRiskScore < selected.riskScore
                              ? `Reduced by ${selected.riskScore - selected.treatmentRiskScore}`
                              : 'No improvement'}
                          </Badge>
                        )}
                      </div>

                      <Separator />

                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Treatment Cost</Label>
                          <Input
                            type="number"
                            min={0}
                            value={selected.treatmentCost ?? ''}
                            onChange={(e) =>
                              updateTreatment(selected.safeguardId, {
                                treatmentCost: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Quarter</Label>
                          <Select
                            value={selected.implementationQuarter}
                            onValueChange={(val) =>
                              updateTreatment(selected.safeguardId, { implementationQuarter: val as any })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Quarter" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Q1">Q1</SelectItem>
                              <SelectItem value="Q2">Q2</SelectItem>
                              <SelectItem value="Q3">Q3</SelectItem>
                              <SelectItem value="Q4">Q4</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Year</Label>
                          <Input
                            type="number"
                            min={2024}
                            max={2035}
                            value={selected.implementationYear ?? ''}
                            onChange={(e) =>
                              updateTreatment(selected.safeguardId, {
                                implementationYear: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            placeholder="2026"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              )}
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center h-64">
              <p className="text-muted-foreground">Select a safeguard from the left panel to begin scoring.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
