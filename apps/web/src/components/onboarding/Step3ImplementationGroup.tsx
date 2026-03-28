import { Shield, ShieldCheck, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ImplementationGroup } from '@/types'

interface Step3ImplementationGroupProps {
  selected?: ImplementationGroup
  onChange: (ig: ImplementationGroup) => void
}

const groups: {
  ig: ImplementationGroup
  title: string
  subtitle: string
  description: string
  safeguards: number
  icon: typeof Shield
  color: string
}[] = [
  {
    ig: 'IG1',
    title: 'IG1 - Essential Cyber Hygiene',
    subtitle: '56 Safeguards',
    description:
      'Recommended for small to mid-size organisations with limited IT resources. Focuses on the most essential security controls that every organisation should implement.',
    safeguards: 56,
    icon: Shield,
    color: 'border-blue-300 bg-blue-50 dark:bg-blue-950/30',
  },
  {
    ig: 'IG2',
    title: 'IG2 - Expanded Cyber Hygiene',
    subtitle: '130 Total Safeguards',
    description:
      'Recommended for organisations with dedicated IT staff managing enterprise-grade infrastructure. Builds on IG1 with additional controls for more comprehensive protection.',
    safeguards: 130,
    icon: ShieldCheck,
    color: 'border-green-300 bg-green-50 dark:bg-green-950/30',
  },
  {
    ig: 'IG3',
    title: 'IG3 - Comprehensive',
    subtitle: '153 Total Safeguards',
    description:
      'Recommended for large enterprises with dedicated security teams. Includes all controls for comprehensive defence against sophisticated attacks.',
    safeguards: 153,
    icon: ShieldAlert,
    color: 'border-purple-300 bg-purple-50 dark:bg-purple-950/30',
  },
]

const maxSafeguards = 153

export function Step3ImplementationGroup({ selected, onChange }: Step3ImplementationGroupProps) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Implementation Group</h3>
        <p className="text-sm text-muted-foreground">
          Choose the CIS Implementation Group that matches your organisation's size, resources, and risk profile.
        </p>
      </div>

      <div className="space-y-4">
        {groups.map((group) => {
          const isSelected = selected === group.ig
          const Icon = group.icon

          return (
            <button
              key={group.ig}
              type="button"
              onClick={() => onChange(group.ig)}
              className={cn(
                'w-full rounded-xl border-2 p-5 text-left transition-all hover:shadow-md',
                isSelected
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-border hover:border-primary/30'
              )}
            >
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    'flex items-center justify-center w-12 h-12 rounded-lg shrink-0',
                    isSelected ? 'bg-primary text-primary-foreground' : group.color
                  )}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold">{group.title}</h4>
                    <span className="text-sm font-medium text-muted-foreground">{group.subtitle}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{group.description}</p>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Safeguard coverage</span>
                      <span>{group.safeguards}/{maxSafeguards}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          isSelected ? 'bg-primary' : 'bg-muted-foreground/30'
                        )}
                        style={{ width: `${(group.safeguards / maxSafeguards) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
