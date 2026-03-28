import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Step1Organisation } from './Step1Organisation'
import { Step2TechStack } from './Step2TechStack'
import { Step3ImplementationGroup } from './Step3ImplementationGroup'
import { Step4Roles } from './Step4Roles'
import { Step5Regulations } from './Step5Regulations'
import { Step6Assessment } from './Step6Assessment'
import type { OnboardingData, ImplementationGroup, TechnologyStack } from '@/types'

const STEPS = [
  { title: 'Organisation', description: 'Company details' },
  { title: 'Tech Stack', description: 'Your tools' },
  { title: 'Implementation Group', description: 'Target level' },
  { title: 'Roles', description: 'Key personnel' },
  { title: 'Regulations', description: 'Frameworks' },
  { title: 'Assessment', description: 'Getting started' },
]

export function OnboardingWizard() {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(0)
  const [data, setData] = useState<OnboardingData>({
    step: 0,
    organisation: {},
    technologyStack: { cloudProviders: [], other: [] },
    roles: [],
    regulatoryFrameworks: [],
    assessmentApproach: 'fresh',
  })

  const progressValue = ((currentStep + 1) / STEPS.length) * 100

  function updateData(partial: Partial<OnboardingData>) {
    setData((prev) => ({ ...prev, ...partial }))
  }

  function handleNext() {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1)
    }
  }

  function handleBack() {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1)
    }
  }

  function handleComplete() {
    // Would submit onboarding data to API
    navigate('/')
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Welcome to CISForge</h2>
            <p className="text-sm text-muted-foreground">Let's set up your organisation</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">
              Step {currentStep + 1} of {STEPS.length}: {STEPS[currentStep].title}
            </span>
            <span className="text-muted-foreground">{STEPS[currentStep].description}</span>
          </div>
          <Progress value={progressValue} className="h-2" />
          <div className="flex justify-between">
            {STEPS.map((step, index) => (
              <div
                key={step.title}
                className={`text-xs ${
                  index <= currentStep ? 'text-primary font-medium' : 'text-muted-foreground'
                }`}
              >
                {index + 1}
              </div>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="min-h-[400px]">
        {currentStep === 0 && (
          <Step1Organisation
            data={data.organisation}
            onChange={(org) => updateData({ organisation: org })}
          />
        )}
        {currentStep === 1 && (
          <Step2TechStack
            data={data.technologyStack}
            onChange={(ts) => updateData({ technologyStack: ts })}
          />
        )}
        {currentStep === 2 && (
          <Step3ImplementationGroup
            selected={data.implementationGroup}
            onChange={(ig) => updateData({ implementationGroup: ig })}
          />
        )}
        {currentStep === 3 && (
          <Step4Roles
            selected={data.roles}
            onChange={(roles) => updateData({ roles })}
          />
        )}
        {currentStep === 4 && (
          <Step5Regulations
            selected={data.regulatoryFrameworks}
            onChange={(frameworks) => updateData({ regulatoryFrameworks: frameworks })}
          />
        )}
        {currentStep === 5 && (
          <Step6Assessment
            approach={data.assessmentApproach}
            onChange={(approach) => updateData({ assessmentApproach: approach })}
            onFileSelect={(file) => updateData({ csvFile: file })}
          />
        )}
      </CardContent>

      <CardFooter className="flex justify-between border-t pt-6">
        <Button
          variant="outline"
          onClick={handleBack}
          disabled={currentStep === 0}
        >
          Back
        </Button>
        {currentStep < STEPS.length - 1 ? (
          <Button onClick={handleNext}>Next</Button>
        ) : (
          <Button onClick={handleComplete}>Complete Setup</Button>
        )}
      </CardFooter>
    </Card>
  )
}
