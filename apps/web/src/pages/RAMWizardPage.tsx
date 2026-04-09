import { Navigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useRAMStore } from '@/stores/ram'
import { RAMSetup } from '@/components/ram/RAMSetup'
import { RAMImpactCriteria } from '@/components/ram/RAMImpactCriteria'
import { RAMEnterpriseParameters } from '@/components/ram/RAMEnterpriseParameters'
import { RAMRiskRegister } from '@/components/ram/RAMRiskRegister'
import { RAMDashboard } from '@/components/ram/RAMDashboard'

const IG1_STEPS = [
  { label: 'Setup', component: RAMSetup },
  { label: 'Impact Criteria', component: RAMImpactCriteria },
  { label: 'Risk Acceptance', component: RAMEnterpriseParameters },
  { label: 'Risk Register', component: RAMRiskRegister },
  { label: 'Dashboard', component: RAMDashboard },
]

const IG2_IG3_STEPS = [
  { label: 'Setup', component: RAMSetup },
  { label: 'Impact Criteria Survey', component: RAMImpactCriteria },
  { label: 'Enterprise Parameters', component: RAMEnterpriseParameters },
  { label: 'Risk Register', component: RAMRiskRegister },
  { label: 'Dashboard', component: RAMDashboard },
]

function getSteps(ig: string) {
  return ig === 'IG1' ? IG1_STEPS : IG2_IG3_STEPS
}

export default function RAMWizardPage() {
  const { assessment, currentStep, nextStep, prevStep, setStep, saveToLocalStorage } = useRAMStore()

  if (!assessment) {
    return <Navigate to="/ram" replace />
  }

  const steps = getSteps(assessment.enterpriseParams.implementationGroup)
  const StepComponent = steps[currentStep]?.component
  const isFirst = currentStep === 0
  const isLast = currentStep === steps.length - 1

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <nav aria-label="Wizard steps">
        <ol className="flex items-center">
          {steps.map((step, index) => {
            const isActive = index === currentStep
            const isCompleted = index < currentStep
            return (
              <li key={step.label} className="flex items-center flex-1 last:flex-none">
                <button
                  type="button"
                  onClick={() => setStep(index)}
                  className={cn(
                    'flex items-center gap-2 text-sm font-medium transition-colors',
                    isActive && 'text-primary',
                    isCompleted && 'text-primary/70 hover:text-primary',
                    !isActive && !isCompleted && 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                      isActive && 'border-primary bg-primary text-primary-foreground',
                      isCompleted && 'border-primary bg-primary/10 text-primary',
                      !isActive && !isCompleted && 'border-muted-foreground/30 text-muted-foreground'
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="hidden md:inline">{step.label}</span>
                </button>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      'mx-3 h-px flex-1',
                      isCompleted ? 'bg-primary' : 'bg-border'
                    )}
                  />
                )}
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Step content */}
      <div className="min-h-[400px]">
        {StepComponent && <StepComponent />}
      </div>

      {/* Navigation buttons */}
      <div className="flex items-center justify-between border-t pt-4">
        <Button
          variant="outline"
          onClick={prevStep}
          disabled={isFirst}
          className="gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        <Button variant="outline" onClick={saveToLocalStorage} className="gap-2">
          <Save className="h-4 w-4" />
          Save Progress
        </Button>

        {!isLast ? (
          <Button onClick={nextStep} className="gap-2">
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={saveToLocalStorage} className="gap-2">
            Finish
          </Button>
        )}
      </div>
    </div>
  )
}
