import { useMemo } from 'react'
import { Download } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { cn } from '@/lib/utils'
import { useRAMStore } from '@/stores/ram'
import { getRiskLevel, getRiskLevelColor } from '@/lib/ram-data'

function riskColor(level: 'green' | 'yellow' | 'red') {
  if (level === 'green') return '#22c55e'
  if (level === 'yellow') return '#eab308'
  return '#ef4444'
}

export function RAMDashboard() {
  const { assessment, exportToJSON } = useRAMStore()

  if (!assessment) return null

  const { riskRegister, acceptableRiskThreshold } = assessment

  // Summary stats
  const stats = useMemo(() => {
    const scored = riskRegister.filter((e) => e.riskScore !== null)
    const avgRisk = scored.length > 0 ? scored.reduce((sum, e) => sum + (e.riskScore ?? 0), 0) / scored.length : 0
    const green = scored.filter((e) => getRiskLevel(e.riskScore!, acceptableRiskThreshold) === 'green').length
    const yellow = scored.filter((e) => getRiskLevel(e.riskScore!, acceptableRiskThreshold) === 'yellow').length
    const red = scored.filter((e) => getRiskLevel(e.riskScore!, acceptableRiskThreshold) === 'red').length
    const treated = riskRegister.filter((e) => e.treatmentOption !== '').length
    return { total: riskRegister.length, scored: scored.length, avgRisk, green, yellow, red, treated }
  }, [riskRegister, acceptableRiskThreshold])

  // Risk Heatmap data (5x5 matrix)
  const heatmap = useMemo(() => {
    const cells: { expectancy: number; impact: number; count: number }[] = []
    for (let exp = 1; exp <= 5; exp++) {
      for (let imp = 1; imp <= 5; imp++) {
        const count = riskRegister.filter((e) => {
          if (e.expectancyScore !== exp) return false
          const maxImpact = Math.max(
            e.impactMission ?? 0,
            e.impactOperational ?? 0,
            e.impactFinancial ?? 0,
            e.impactObligations ?? 0
          )
          return maxImpact === imp
        }).length
        cells.push({ expectancy: exp, impact: imp, count })
      }
    }
    return cells
  }, [riskRegister])

  // Risk by Control chart data
  const byControl = useMemo(() => {
    const map = new Map<number, { sum: number; count: number }>()
    for (const e of riskRegister) {
      if (e.riskScore === null) continue
      const existing = map.get(e.controlId) ?? { sum: 0, count: 0 }
      existing.sum += e.riskScore
      existing.count++
      map.set(e.controlId, existing)
    }
    return Array.from(map.entries())
      .map(([controlId, { sum, count }]) => ({
        control: `C${controlId}`,
        avgRisk: Math.round((sum / count) * 10) / 10,
      }))
      .sort((a, b) => Number(a.control.slice(1)) - Number(b.control.slice(1)))
  }, [riskRegister])

  // Risk by Asset Class chart data
  const byAssetClass = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>()
    for (const e of riskRegister) {
      if (e.riskScore === null) continue
      const existing = map.get(e.assetClass) ?? { sum: 0, count: 0 }
      existing.sum += e.riskScore
      existing.count++
      map.set(e.assetClass, existing)
    }
    return Array.from(map.entries()).map(([assetClass, { sum, count }]) => ({
      assetClass,
      avgRisk: Math.round((sum / count) * 10) / 10,
    }))
  }, [riskRegister])

  // Treatment plan by year
  const treatmentPlan = useMemo(() => {
    const map = new Map<string, { count: number; totalCost: number }>()
    for (const e of riskRegister) {
      if (e.treatmentOption !== 'Reduce' || !e.implementationYear) continue
      const key = `${e.implementationYear}-${e.implementationQuarter || 'TBD'}`
      const existing = map.get(key) ?? { count: 0, totalCost: 0 }
      existing.count++
      existing.totalCost += e.treatmentCost ?? 0
      map.set(key, existing)
    }
    return Array.from(map.entries())
      .map(([period, data]) => ({ period, ...data }))
      .sort((a, b) => a.period.localeCompare(b.period))
  }, [riskRegister])

  // CSV Export
  function exportCSV() {
    const headers = [
      'Safeguard ID', 'Title', 'Asset Class', 'VCDB Index', 'NIST Function',
      'Maturity', 'Expectancy', 'Impact Mission', 'Impact Operational',
      'Impact Financial', 'Impact Obligations', 'Risk Score', 'Risk Level',
      'Treatment', 'Treatment Risk Score', 'Treatment Cost',
    ]
    const rows = riskRegister.map((e) => [
      e.safeguardId,
      `"${e.safeguardTitle.replace(/"/g, '""')}"`,
      e.assetClass,
      e.vcdbIndex,
      e.nistFunction,
      e.safeguardMaturityScore ?? '',
      e.expectancyScore ?? '',
      e.impactMission ?? '',
      e.impactOperational ?? '',
      e.impactFinancial ?? '',
      e.impactObligations ?? '',
      e.riskScore ?? '',
      e.riskScore !== null ? getRiskLevel(e.riskScore, acceptableRiskThreshold) : '',
      e.treatmentOption,
      e.treatmentRiskScore ?? '',
      e.treatmentCost ?? '',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cis-ram-risk-register-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function exportJSON() {
    const json = exportToJSON()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cis-ram-assessment-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Export Buttons */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Risk Assessment Dashboard</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1">
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportJSON} className="gap-1">
            <Download className="h-3.5 w-3.5" /> JSON
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">{stats.scored}/{stats.total}</div>
            <div className="text-xs text-muted-foreground">Safeguards Scored</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">{stats.avgRisk.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground">Avg Risk Score</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.green}</div>
            <div className="text-xs text-muted-foreground">Acceptable</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.yellow}</div>
            <div className="text-xs text-muted-foreground text-yellow-700">Unacceptable</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-red-600">{stats.red}</div>
            <div className="text-xs text-muted-foreground text-red-700">Urgent</div>
          </CardContent>
        </Card>
      </div>

      {/* Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Risk Heatmap</CardTitle>
          <CardDescription>Expectancy (x) vs Impact (y). Cell value = safeguard count.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center">
            <div>
              <div className="flex items-end mb-1">
                <div className="w-16" />
                {[1, 2, 3, 4, 5].map((exp) => (
                  <div key={exp} className="w-14 text-center text-xs font-medium text-muted-foreground">
                    {exp}
                  </div>
                ))}
              </div>
              {[5, 4, 3, 2, 1].map((imp) => (
                <div key={imp} className="flex items-center">
                  <div className="w-16 text-right pr-2 text-xs font-medium text-muted-foreground">
                    Impact {imp}
                  </div>
                  {[1, 2, 3, 4, 5].map((exp) => {
                    const cell = heatmap.find((c) => c.expectancy === exp && c.impact === imp)
                    const score = exp * imp
                    const level = getRiskLevel(score, acceptableRiskThreshold)
                    return (
                      <div
                        key={`${exp}-${imp}`}
                        className={cn(
                          'w-14 h-10 flex items-center justify-center text-sm font-bold border border-white rounded',
                          level === 'green' && 'bg-green-100 text-green-800',
                          level === 'yellow' && 'bg-yellow-100 text-yellow-800',
                          level === 'red' && 'bg-red-100 text-red-800'
                        )}
                      >
                        {cell?.count || ''}
                      </div>
                    )
                  })}
                </div>
              ))}
              <div className="flex mt-1">
                <div className="w-16" />
                <div className="flex-1 text-center text-xs text-muted-foreground">Expectancy Score</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By Control */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Average Risk by CIS Control</CardTitle>
          </CardHeader>
          <CardContent>
            {byControl.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byControl}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="control" fontSize={11} />
                  <YAxis domain={[0, 25]} />
                  <Tooltip />
                  <Bar dataKey="avgRisk" name="Avg Risk">
                    {byControl.map((entry, i) => (
                      <Cell key={i} fill={riskColor(getRiskLevel(entry.avgRisk, acceptableRiskThreshold))} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">No scored safeguards yet.</p>
            )}
          </CardContent>
        </Card>

        {/* By Asset Class */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Average Risk by Asset Class</CardTitle>
          </CardHeader>
          <CardContent>
            {byAssetClass.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byAssetClass}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="assetClass" fontSize={11} />
                  <YAxis domain={[0, 25]} />
                  <Tooltip />
                  <Bar dataKey="avgRisk" name="Avg Risk">
                    {byAssetClass.map((entry, i) => (
                      <Cell key={i} fill={riskColor(getRiskLevel(entry.avgRisk, acceptableRiskThreshold))} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">No scored safeguards yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Treatment Plan */}
      {treatmentPlan.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Treatment Plan Summary</CardTitle>
            <CardDescription>Cost breakdown by implementation period.</CardDescription>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 font-medium">Period</th>
                  <th className="text-right py-2 font-medium">Safeguards</th>
                  <th className="text-right py-2 font-medium">Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {treatmentPlan.map((row) => (
                  <tr key={row.period} className="border-b last:border-0">
                    <td className="py-2">{row.period}</td>
                    <td className="py-2 text-right">{row.count}</td>
                    <td className="py-2 text-right font-mono">
                      {row.totalCost > 0 ? `$${row.totalCost.toLocaleString()}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Full Risk Register Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Risk Register</CardTitle>
          <CardDescription>Full list of all safeguards with scores.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-2 font-medium">ID</th>
                  <th className="text-left py-2 pr-2 font-medium min-w-[200px]">Title</th>
                  <th className="text-left py-2 pr-2 font-medium">Asset</th>
                  <th className="text-center py-2 px-1 font-medium">Mat.</th>
                  <th className="text-center py-2 px-1 font-medium">Exp.</th>
                  <th className="text-center py-2 px-1 font-medium">Imp.</th>
                  <th className="text-center py-2 px-1 font-medium">Risk</th>
                  <th className="text-center py-2 px-1 font-medium">Treatment</th>
                  <th className="text-center py-2 px-1 font-medium">Tx Risk</th>
                </tr>
              </thead>
              <tbody>
                {riskRegister.map((e) => {
                  const maxImpact = Math.max(
                    e.impactMission ?? 0,
                    e.impactOperational ?? 0,
                    e.impactFinancial ?? 0,
                    e.impactObligations ?? 0
                  )
                  return (
                    <tr key={e.safeguardId} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="py-1.5 pr-2 font-mono font-medium">{e.safeguardId}</td>
                      <td className="py-1.5 pr-2 truncate max-w-[250px]">{e.safeguardTitle}</td>
                      <td className="py-1.5 pr-2">{e.assetClass}</td>
                      <td className="py-1.5 px-1 text-center">{e.safeguardMaturityScore ?? '—'}</td>
                      <td className="py-1.5 px-1 text-center">{e.expectancyScore ?? '—'}</td>
                      <td className="py-1.5 px-1 text-center">{maxImpact || '—'}</td>
                      <td className="py-1.5 px-1 text-center">
                        {e.riskScore !== null ? (
                          <span
                            className={cn(
                              'inline-flex px-1.5 py-0.5 rounded text-xs font-bold',
                              getRiskLevelColor(getRiskLevel(e.riskScore, acceptableRiskThreshold))
                            )}
                          >
                            {e.riskScore}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-1.5 px-1 text-center">{e.treatmentOption || '—'}</td>
                      <td className="py-1.5 px-1 text-center">
                        {e.treatmentRiskScore !== null ? e.treatmentRiskScore : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
