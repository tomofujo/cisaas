import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { scoreToGrade } from '@/lib/utils'

interface ComplianceScoreRingProps {
  score: number
  implementedCount: number
  totalCount: number
  implementationGroup: string
}

export function ComplianceScoreRing({
  score,
  implementedCount,
  totalCount,
  implementationGroup,
}: ComplianceScoreRingProps) {
  const { grade, color } = scoreToGrade(score)

  const data = [{ name: 'Score', value: score, fill: getScoreColor(score) }]

  function getScoreColor(s: number): string {
    if (s >= 80) return 'hsl(142, 71%, 45%)'
    if (s >= 60) return 'hsl(45, 93%, 47%)'
    if (s >= 40) return 'hsl(25, 95%, 53%)'
    return 'hsl(0, 84%, 60%)'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Overall Compliance Score</CardTitle>
        <p className="text-sm text-muted-foreground">Implementation Group: {implementationGroup}</p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-8">
          <div className="relative w-36 h-36">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="70%"
                outerRadius="100%"
                barSize={12}
                data={data}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar
                  background={{ fill: 'hsl(var(--muted))' }}
                  dataKey="value"
                  angleAxisId={0}
                  cornerRadius={6}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold">{score}%</span>
              <span className={`text-xl font-bold ${color}`}>{grade}</span>
            </div>
          </div>

          <div className="space-y-4 flex-1">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Implemented</span>
                <span className="font-medium text-green-600">{implementedCount}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full transition-all"
                  style={{ width: `${totalCount > 0 ? (implementedCount / totalCount) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Total Safeguards</span>
                <span className="font-medium">{totalCount}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {totalCount - implementedCount} safeguards remaining to implement
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              {[
                { label: 'Compliant', value: implementedCount, color: 'text-green-600' },
                { label: 'Gaps', value: totalCount - implementedCount, color: 'text-red-500' },
              ].map((stat) => (
                <div key={stat.label} className="bg-muted rounded-lg p-3">
                  <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
