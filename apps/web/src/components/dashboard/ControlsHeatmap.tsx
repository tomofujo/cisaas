import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip'
import type { ComplianceScore } from '@/types'

interface ControlsHeatmapProps {
  controlScores: ComplianceScore[]
}

const CIS_CONTROLS = [
  { id: 1, title: 'Inventory and Control of Enterprise Assets' },
  { id: 2, title: 'Inventory and Control of Software Assets' },
  { id: 3, title: 'Data Protection' },
  { id: 4, title: 'Secure Configuration of Enterprise Assets and Software' },
  { id: 5, title: 'Account Management' },
  { id: 6, title: 'Access Control Management' },
  { id: 7, title: 'Continuous Vulnerability Management' },
  { id: 8, title: 'Audit Log Management' },
  { id: 9, title: 'Email and Web Browser Protections' },
  { id: 10, title: 'Malware Defenses' },
  { id: 11, title: 'Data Recovery' },
  { id: 12, title: 'Network Infrastructure Management' },
  { id: 13, title: 'Network Monitoring and Defense' },
  { id: 14, title: 'Security Awareness and Skills Training' },
  { id: 15, title: 'Service Provider Management' },
  { id: 16, title: 'Application Software Security' },
  { id: 17, title: 'Incident Response Management' },
  { id: 18, title: 'Penetration Testing' },
]

function getHeatmapColor(score: number): string {
  if (score === 0) return 'bg-gray-100 dark:bg-gray-800'
  if (score < 25) return 'bg-red-100 dark:bg-red-950'
  if (score < 50) return 'bg-orange-100 dark:bg-orange-950'
  if (score < 75) return 'bg-yellow-100 dark:bg-yellow-950'
  if (score < 90) return 'bg-green-100 dark:bg-green-950'
  return 'bg-green-200 dark:bg-green-900'
}

function getTextColor(score: number): string {
  if (score === 0) return 'text-gray-500'
  if (score < 25) return 'text-red-700 dark:text-red-300'
  if (score < 50) return 'text-orange-700 dark:text-orange-300'
  if (score < 75) return 'text-yellow-700 dark:text-yellow-300'
  return 'text-green-700 dark:text-green-300'
}

export function ControlsHeatmap({ controlScores }: ControlsHeatmapProps) {
  const scoreMap = new Map(controlScores.map((cs) => [cs.controlId, cs]))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Controls Compliance Heatmap</CardTitle>
        <p className="text-sm text-muted-foreground">All 18 CIS Controls — color coded by implementation score</p>
      </CardHeader>
      <CardContent>
        <TooltipProvider>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {CIS_CONTROLS.map((control) => {
              const score = scoreMap.get(control.id)
              const scoreVal = score?.score ?? 0
              const bgColor = getHeatmapColor(scoreVal)
              const textColor = getTextColor(scoreVal)

              return (
                <Tooltip key={control.id} delayDuration={200}>
                  <TooltipTrigger asChild>
                    <div
                      className={`${bgColor} rounded-lg p-3 cursor-pointer hover:ring-2 hover:ring-primary transition-all`}
                    >
                      <div className={`text-lg font-bold ${textColor}`}>
                        {control.id}
                      </div>
                      <div className={`text-xs font-semibold mt-1 ${textColor}`}>
                        {scoreVal}%
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <div>
                      <p className="font-semibold">CIS {control.id}: {control.title}</p>
                      <p className="text-xs mt-1">
                        Score: <span className="font-medium">{scoreVal}%</span>
                        {score && (
                          <> ({score.implementedCount}/{score.totalCount} safeguards)</>
                        )}
                      </p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </TooltipProvider>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 flex-wrap">
          {[
            { label: 'No data', color: 'bg-gray-100 dark:bg-gray-800' },
            { label: '< 25%', color: 'bg-red-100 dark:bg-red-950' },
            { label: '25–49%', color: 'bg-orange-100 dark:bg-orange-950' },
            { label: '50–74%', color: 'bg-yellow-100 dark:bg-yellow-950' },
            { label: '75–89%', color: 'bg-green-100 dark:bg-green-950' },
            { label: '≥ 90%', color: 'bg-green-200 dark:bg-green-900' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className={`w-3 h-3 rounded ${item.color}`} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
