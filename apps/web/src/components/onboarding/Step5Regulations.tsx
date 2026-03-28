import { cn } from '@/lib/utils'

interface Step5RegulationsProps {
  selected: string[]
  onChange: (frameworks: string[]) => void
}

const REGULATIONS = [
  { id: 'GDPR', label: 'GDPR', region: 'EU' },
  { id: 'UK_GDPR', label: 'UK GDPR', region: 'UK' },
  { id: 'NIS2', label: 'NIS2', region: 'EU' },
  { id: 'DORA', label: 'DORA', region: 'EU' },
  { id: 'PCI_DSS', label: 'PCI-DSS', region: 'Global' },
  { id: 'HIPAA', label: 'HIPAA', region: 'US' },
  { id: 'SOX', label: 'SOX', region: 'US' },
  { id: 'CE', label: 'Cyber Essentials', region: 'UK' },
  { id: 'CE_PLUS', label: 'Cyber Essentials Plus', region: 'UK' },
  { id: 'ISO_27001', label: 'ISO 27001', region: 'Global' },
  { id: 'SOC2', label: 'SOC 2', region: 'Global' },
  { id: 'NIST_CSF', label: 'NIST CSF', region: 'US' },
  { id: 'CMMC', label: 'CMMC', region: 'US' },
]

export function Step5Regulations({ selected, onChange }: Step5RegulationsProps) {
  function toggle(id: string) {
    if (selected.includes(id)) {
      onChange(selected.filter((r) => r !== id))
    } else {
      onChange([...selected, id])
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Regulatory Frameworks</h3>
        <p className="text-sm text-muted-foreground">
          Select the regulations and frameworks your organisation needs to comply with. This helps us map CIS Controls to your compliance requirements.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {REGULATIONS.map((reg) => {
          const isSelected = selected.includes(reg.id)
          return (
            <button
              key={reg.id}
              type="button"
              onClick={() => toggle(reg.id)}
              className={cn(
                'rounded-lg border p-4 text-left transition-all hover:border-primary/50',
                isSelected
                  ? 'border-primary bg-primary/5'
                  : 'border-border'
              )}
            >
              <p className="font-medium text-sm">{reg.label}</p>
              <p className="text-xs text-muted-foreground">{reg.region}</p>
            </button>
          )
        })}
      </div>

      {selected.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {selected.length} framework{selected.length !== 1 ? 's' : ''} selected
        </p>
      )}
    </div>
  )
}
