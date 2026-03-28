import { useCallback } from 'react'
import { Shield, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { OnboardingData } from '@/types'

interface Step6AssessmentProps {
  approach: OnboardingData['assessmentApproach']
  onChange: (approach: OnboardingData['assessmentApproach']) => void
  onFileSelect: (file: File) => void
}

export function Step6Assessment({ approach, onChange, onFileSelect }: Step6AssessmentProps) {
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file) onFileSelect(file)
    },
    [onFileSelect]
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) onFileSelect(file)
    },
    [onFileSelect]
  )

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Get Started</h3>
        <p className="text-sm text-muted-foreground">
          Choose how you'd like to begin your CIS Controls assessment.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onChange('fresh')}
          className={cn(
            'rounded-xl border-2 p-6 text-left transition-all hover:shadow-md',
            approach === 'fresh'
              ? 'border-primary ring-2 ring-primary/20'
              : 'border-border hover:border-primary/30'
          )}
        >
          <div className="flex flex-col items-center text-center gap-3">
            <div
              className={cn(
                'flex items-center justify-center w-14 h-14 rounded-xl',
                approach === 'fresh'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              <Shield className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-semibold">Start Fresh Assessment</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Begin a new assessment from scratch. Walk through each CIS Control and safeguard systematically.
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange('import')}
          className={cn(
            'rounded-xl border-2 p-6 text-left transition-all hover:shadow-md',
            approach === 'import'
              ? 'border-primary ring-2 ring-primary/20'
              : 'border-border hover:border-primary/30'
          )}
        >
          <div className="flex flex-col items-center text-center gap-3">
            <div
              className={cn(
                'flex items-center justify-center w-14 h-14 rounded-xl',
                approach === 'import'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              <Upload className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-semibold">Import Existing Data</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Upload a CSV or spreadsheet with your existing assessment data to pre-populate safeguard statuses.
              </p>
            </div>
          </div>
        </button>
      </div>

      {approach === 'import' && (
        <div
          className="border-2 border-dashed rounded-xl p-8 text-center transition-colors hover:border-primary/50"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">Drag and drop your file here</p>
          <p className="text-xs text-muted-foreground mt-1 mb-3">
            Supports CSV, XLSX files
          </p>
          <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-primary hover:underline font-medium">
            Or browse files
            <input
              type="file"
              className="hidden"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileInput}
            />
          </label>
        </div>
      )}
    </div>
  )
}
