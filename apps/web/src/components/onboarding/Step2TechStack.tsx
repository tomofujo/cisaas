import { cn } from '@/lib/utils'
import type { TechnologyStack } from '@/types'

interface Step2TechStackProps {
  data: Partial<TechnologyStack>
  onChange: (data: Partial<TechnologyStack>) => void
}

interface TechOption {
  value: string
  label: string
}

interface TechCategory {
  key: keyof TechnologyStack
  title: string
  multi?: boolean
  options: TechOption[]
}

const categories: TechCategory[] = [
  {
    key: 'identityProvider',
    title: 'Identity Provider',
    options: [
      { value: 'Microsoft Entra ID', label: 'Microsoft Entra ID' },
      { value: 'Okta', label: 'Okta' },
      { value: 'Google Workspace', label: 'Google Workspace' },
      { value: 'JumpCloud', label: 'JumpCloud' },
      { value: 'Other', label: 'Other' },
    ],
  },
  {
    key: 'endpointProtection',
    title: 'Endpoint Protection',
    options: [
      { value: 'Microsoft Defender', label: 'Microsoft Defender' },
      { value: 'CrowdStrike', label: 'CrowdStrike' },
      { value: 'SentinelOne', label: 'SentinelOne' },
      { value: 'Sophos', label: 'Sophos' },
      { value: 'Other', label: 'Other' },
    ],
  },
  {
    key: 'emailSecurity',
    title: 'Email Platform',
    options: [
      { value: 'Microsoft 365', label: 'Microsoft 365' },
      { value: 'Google Workspace', label: 'Google Workspace' },
      { value: 'Other', label: 'Other' },
    ],
  },
  {
    key: 'cloudProviders',
    title: 'Cloud Providers',
    multi: true,
    options: [
      { value: 'AWS', label: 'AWS' },
      { value: 'Azure', label: 'Azure' },
      { value: 'GCP', label: 'GCP' },
      { value: 'None', label: 'None' },
    ],
  },
  {
    key: 'siem',
    title: 'SIEM',
    options: [
      { value: 'Microsoft Sentinel', label: 'Microsoft Sentinel' },
      { value: 'Splunk', label: 'Splunk' },
      { value: 'Elastic', label: 'Elastic' },
      { value: 'None', label: 'None' },
    ],
  },
]

export function Step2TechStack({ data, onChange }: Step2TechStackProps) {
  function handleSelect(category: TechCategory, value: string) {
    if (category.multi) {
      const current = (data[category.key] as string[] | undefined) ?? []
      if (value === 'None') {
        onChange({ ...data, [category.key]: ['None'] })
      } else {
        const filtered = current.filter((v) => v !== 'None')
        const updated = filtered.includes(value)
          ? filtered.filter((v) => v !== value)
          : [...filtered, value]
        onChange({ ...data, [category.key]: updated })
      }
    } else {
      const currentValue = data[category.key]
      onChange({ ...data, [category.key]: currentValue === value ? undefined : value })
    }
  }

  function isSelected(category: TechCategory, value: string): boolean {
    if (category.multi) {
      const current = (data[category.key] as string[] | undefined) ?? []
      return current.includes(value)
    }
    return data[category.key] === value
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Technology Stack</h3>
        <p className="text-sm text-muted-foreground">
          Select the tools your organisation uses. This helps us provide contextual recommendations.
        </p>
      </div>

      {categories.map((category) => (
        <div key={category.key as string} className="space-y-2">
          <p className="text-sm font-medium">
            {category.title}
            {category.multi && (
              <span className="text-muted-foreground font-normal ml-1">(multi-select)</span>
            )}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {category.options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleSelect(category, option.value)}
                className={cn(
                  'rounded-lg border p-3 text-sm font-medium text-left transition-all hover:border-primary/50',
                  isSelected(category, option.value)
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border text-foreground'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
