import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  ShieldCheck,
  Monitor,
  Network,
  Search,
  Headphones,
  Users,
  Scale,
  Plus,
  X,
} from 'lucide-react'

interface RoleOption {
  label: string
  icon: React.ElementType
}

const DEFAULT_ROLES: RoleOption[] = [
  { label: 'CISO', icon: ShieldCheck },
  { label: 'IT Manager', icon: Monitor },
  { label: 'Network Administrator', icon: Network },
  { label: 'Security Analyst', icon: Search },
  { label: 'Help Desk Manager', icon: Headphones },
  { label: 'HR Manager', icon: Users },
  { label: 'Compliance Officer', icon: Scale },
]

interface Step4RolesProps {
  selected: string[]
  onChange: (roles: string[]) => void
}

export function Step4Roles({ selected, onChange }: Step4RolesProps) {
  const [showCustomInput, setShowCustomInput] = useState(false)
  const [customRole, setCustomRole] = useState('')

  const defaultLabels = DEFAULT_ROLES.map((r) => r.label)
  const customRoles = selected.filter((r) => !defaultLabels.includes(r))

  function toggleRole(role: string) {
    if (selected.includes(role)) {
      onChange(selected.filter((r) => r !== role))
    } else {
      onChange([...selected, role])
    }
  }

  function addCustomRole() {
    const trimmed = customRole.trim()
    if (trimmed && !selected.includes(trimmed)) {
      onChange([...selected, trimmed])
    }
    setCustomRole('')
    setShowCustomInput(false)
  }

  function removeCustomRole(role: string) {
    onChange(selected.filter((r) => r !== role))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Define roles in your organisation</h2>
        <p className="text-sm text-muted-foreground">
          Select the roles that will be responsible for CIS Controls implementation.
          Tasks and safeguards can be assigned to these roles.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {DEFAULT_ROLES.map((role) => {
          const isSelected = selected.includes(role.label)
          return (
            <Card
              key={role.label}
              className={cn(
                'cursor-pointer transition-all hover:shadow-md',
                isSelected
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'hover:border-muted-foreground/30'
              )}
              onClick={() => toggleRole(role.label)}
            >
              <CardContent className="flex flex-col items-center gap-2 p-4">
                <div
                  className={cn(
                    'flex items-center justify-center w-10 h-10 rounded-full',
                    isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  )}
                >
                  <role.icon className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium text-center">{role.label}</span>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {customRoles.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Custom Roles
          </p>
          <div className="flex flex-wrap gap-2">
            {customRoles.map((role) => (
              <div
                key={role}
                className="flex items-center gap-1.5 rounded-full border border-primary bg-primary/5 px-3 py-1.5 text-sm font-medium"
              >
                {role}
                <button
                  onClick={() => removeCustomRole(role)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showCustomInput ? (
        <div className="flex items-center gap-2">
          <Input
            placeholder="Enter custom role name"
            value={customRole}
            onChange={(e) => setCustomRole(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addCustomRole()
              if (e.key === 'Escape') setShowCustomInput(false)
            }}
            autoFocus
          />
          <Button size="sm" onClick={addCustomRole} disabled={!customRole.trim()}>
            Add
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setShowCustomInput(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button variant="outline" className="gap-2" onClick={() => setShowCustomInput(true)}>
          <Plus className="h-4 w-4" />
          Add Custom Role
        </Button>
      )}
    </div>
  )
}
