import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  RAMAssessment,
  RAMEnterpriseParams,
  ImpactCriteria,
  InherentRiskEntry,
  RiskRegisterEntry,
  RAMAssetClass,
  ImpactLevel,
  RAMMaturityScore,
  RiskTreatmentOption,
  ImplementationQuarter,
} from '@/types/ram'
import {
  DEFAULT_IMPACT_CRITERIA,
  RAM_SAFEGUARDS,
  VCDB_INDEX,
  calculateExpectancy,
  calculateRiskScore,
} from '@/lib/ram-data'
import { generateId } from '@/lib/utils'

const STORAGE_PREFIX = 'cisforge-ram-'
const ASSET_CLASSES: RAMAssetClass[] = [
  'Devices',
  'Software',
  'Data',
  'Network',
  'Users',
  'Documentation',
]

interface RAMState {
  // Current assessment
  assessment: RAMAssessment | null

  // Wizard step tracking (0-based)
  currentStep: number

  // Loading/saving state
  isSaving: boolean

  // Actions
  createAssessment: (params: RAMEnterpriseParams) => void
  loadAssessment: (id: string) => void

  // Wizard navigation
  setStep: (step: number) => void
  nextStep: () => void
  prevStep: () => void

  // Enterprise params
  updateEnterpriseParams: (params: Partial<RAMEnterpriseParams>) => void

  // Impact criteria
  updateImpactCriteria: (criteria: ImpactCriteria) => void
  updateImpactCriteriaDescription: (
    category: keyof ImpactCriteria,
    level: number,
    description: string
  ) => void

  // Risk acceptance
  setAcceptableRiskThreshold: (threshold: number) => void

  // Inherent risk (IG2/IG3)
  updateInherentRisk: (assetClass: RAMAssetClass, data: Partial<InherentRiskEntry>) => void

  // Risk register - per safeguard updates
  updateSafeguardField: (safeguardId: string, field: keyof RiskRegisterEntry, value: any) => void
  updateSafeguardMaturity: (safeguardId: string, score: RAMMaturityScore) => void
  updateSafeguardImpact: (
    safeguardId: string,
    category: 'impactMission' | 'impactOperational' | 'impactFinancial' | 'impactObligations',
    value: ImpactLevel | null
  ) => void

  // Risk treatment
  updateTreatment: (safeguardId: string, data: Partial<RiskRegisterEntry>) => void

  // Recalculate all scores
  recalculateScores: () => void

  // Persistence
  saveToLocalStorage: () => void
  listSavedAssessments: () => { id: string; name: string; ig: string; updatedAt: string }[]
  deleteAssessment: (id: string) => void

  // Export
  exportToJSON: () => string
  importFromJSON: (json: string) => void
}

function buildEmptyRiskRegisterEntry(safeguard: (typeof RAM_SAFEGUARDS)[number]): RiskRegisterEntry {
  return {
    safeguardId: safeguard.safeguardId,
    safeguardTitle: safeguard.safeguardTitle,
    controlId: safeguard.controlId,
    assetClass: safeguard.assetClass,
    assetName: safeguard.assetName ?? '',
    ig1: safeguard.ig1,
    ig2: safeguard.ig2,
    ig3: safeguard.ig3,
    nistFunction: safeguard.nistFunction,
    vcdbIndex: safeguard.vcdbIndex,

    // Risk analysis - user inputs
    ourImplementation: '',
    evidenceOfImplementation: '',
    vulnerabilities: '',
    safeguardMaturityScore: null,

    // Auto-calculated
    expectancyScore: null,

    // Impact scores - user inputs
    impactMission: null,
    impactOperational: null,
    impactFinancial: null,
    impactObligations: null,

    // Auto-calculated
    riskScore: null,

    // Risk treatment - all start empty
    treatmentOption: '',
    treatmentSafeguardId: '',
    treatmentSafeguardTitle: '',
    plannedImplementation: '',
    treatmentMaturityScore: null,
    treatmentExpectancyScore: null,
    treatmentImpactMission: null,
    treatmentImpactOperational: null,
    treatmentImpactFinancial: null,
    treatmentImpactObligations: null,
    treatmentRiskScore: null,
    reasonableAndAcceptable: null,
    treatmentCost: null,
    implementationQuarter: '',
    implementationYear: null,
  }
}

function filterSafeguardsByIG(ig: 'IG1' | 'IG2' | 'IG3'): RiskRegisterEntry[] {
  return RAM_SAFEGUARDS.filter((s) => {
    if (ig === 'IG1') return s.ig1
    if (ig === 'IG2') return s.ig2
    if (ig === 'IG3') return s.ig3
    return false
  }).map(buildEmptyRiskRegisterEntry)
}

function buildDefaultInherentRisk(): InherentRiskEntry[] {
  return ASSET_CLASSES.map((assetClass) => ({
    assetClass,
    missionImpact: 3 as ImpactLevel,
    operationalImpact: 3 as ImpactLevel,
    financialImpact: 3 as ImpactLevel,
    obligationsImpact: 3 as ImpactLevel,
  }))
}

function recalculateEntry(entry: RiskRegisterEntry): RiskRegisterEntry {
  const updated = { ...entry }

  // Calculate expectancy from maturity
  if (updated.safeguardMaturityScore !== null) {
    updated.expectancyScore = calculateExpectancy(
      updated.safeguardMaturityScore,
      updated.vcdbIndex
    )
  }

  // Calculate risk score from expectancy and impacts
  if (updated.expectancyScore !== null) {
    updated.riskScore = calculateRiskScore(
      updated.expectancyScore,
      updated.impactMission,
      updated.impactOperational,
      updated.impactFinancial,
      updated.impactObligations
    )
  }

  // Calculate treatment scores
  if (updated.treatmentMaturityScore !== null) {
    updated.treatmentExpectancyScore = calculateExpectancy(
      updated.treatmentMaturityScore,
      updated.vcdbIndex
    )
  }

  if (updated.treatmentExpectancyScore !== null) {
    updated.treatmentRiskScore = calculateRiskScore(
      updated.treatmentExpectancyScore,
      updated.treatmentImpactMission,
      updated.treatmentImpactOperational,
      updated.treatmentImpactFinancial,
      updated.treatmentImpactObligations
    )
  }

  return updated
}

export const useRAMStore = create<RAMState>()(
  persist(
    (set, get) => ({
      assessment: null,
      currentStep: 0,
      isSaving: false,

      createAssessment: (params: RAMEnterpriseParams) => {
        const now = new Date().toISOString()
        const assessment: RAMAssessment = {
          id: generateId(),
          enterpriseParams: params,
          impactCriteria: structuredClone(DEFAULT_IMPACT_CRITERIA),
          acceptableRiskThreshold: 0,
          inherentRisk: buildDefaultInherentRisk(),
          riskRegister: filterSafeguardsByIG(params.implementationGroup),
          createdAt: now,
          updatedAt: now,
        }
        set({ assessment, currentStep: 0 })
      },

      loadAssessment: (id: string) => {
        const raw = localStorage.getItem(`${STORAGE_PREFIX}${id}`)
        if (!raw) return
        try {
          const assessment = JSON.parse(raw) as RAMAssessment
          set({ assessment, currentStep: 0 })
        } catch {
          // Corrupted data -- ignore
        }
      },

      // Wizard navigation
      setStep: (step: number) => set({ currentStep: step }),
      nextStep: () => set((state) => ({ currentStep: state.currentStep + 1 })),
      prevStep: () => set((state) => ({ currentStep: Math.max(0, state.currentStep - 1) })),

      // Enterprise params
      updateEnterpriseParams: (params: Partial<RAMEnterpriseParams>) => {
        const { assessment } = get()
        if (!assessment) return
        set({
          assessment: {
            ...assessment,
            enterpriseParams: { ...assessment.enterpriseParams, ...params },
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Impact criteria -- full replacement
      updateImpactCriteria: (criteria: ImpactCriteria) => {
        const { assessment } = get()
        if (!assessment) return
        set({
          assessment: {
            ...assessment,
            impactCriteria: criteria,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Impact criteria -- single description update
      updateImpactCriteriaDescription: (
        category: keyof ImpactCriteria,
        level: number,
        description: string
      ) => {
        const { assessment } = get()
        if (!assessment) return

        const updatedLevels = assessment.impactCriteria[category].map((l) =>
          l.level === level ? { ...l, description } : l
        )

        set({
          assessment: {
            ...assessment,
            impactCriteria: {
              ...assessment.impactCriteria,
              [category]: updatedLevels,
            },
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Risk acceptance threshold
      setAcceptableRiskThreshold: (threshold: number) => {
        const { assessment } = get()
        if (!assessment) return
        set({
          assessment: {
            ...assessment,
            acceptableRiskThreshold: threshold,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Inherent risk
      updateInherentRisk: (assetClass: RAMAssetClass, data: Partial<InherentRiskEntry>) => {
        const { assessment } = get()
        if (!assessment) return

        const updatedEntries = assessment.inherentRisk.map((entry) =>
          entry.assetClass === assetClass ? { ...entry, ...data } : entry
        )

        set({
          assessment: {
            ...assessment,
            inherentRisk: updatedEntries,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Risk register -- generic field update
      updateSafeguardField: (
        safeguardId: string,
        field: keyof RiskRegisterEntry,
        value: any
      ) => {
        const { assessment } = get()
        if (!assessment) return

        const updatedRegister = assessment.riskRegister.map((entry) =>
          entry.safeguardId === safeguardId ? { ...entry, [field]: value } : entry
        )

        set({
          assessment: {
            ...assessment,
            riskRegister: updatedRegister,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Maturity score with auto-calculation
      updateSafeguardMaturity: (safeguardId: string, score: RAMMaturityScore) => {
        const { assessment } = get()
        if (!assessment) return

        const updatedRegister = assessment.riskRegister.map((entry) => {
          if (entry.safeguardId !== safeguardId) return entry

          const updated = { ...entry, safeguardMaturityScore: score }
          updated.expectancyScore = calculateExpectancy(score, entry.vcdbIndex)
          updated.riskScore = calculateRiskScore(
            updated.expectancyScore,
            updated.impactMission,
            updated.impactOperational,
            updated.impactFinancial,
            updated.impactObligations
          )
          return updated
        })

        set({
          assessment: {
            ...assessment,
            riskRegister: updatedRegister,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Impact update with auto-calculation
      updateSafeguardImpact: (
        safeguardId: string,
        category: 'impactMission' | 'impactOperational' | 'impactFinancial' | 'impactObligations',
        value: ImpactLevel | null
      ) => {
        const { assessment } = get()
        if (!assessment) return

        const updatedRegister = assessment.riskRegister.map((entry) => {
          if (entry.safeguardId !== safeguardId) return entry

          const updated = { ...entry, [category]: value }

          if (updated.expectancyScore !== null) {
            updated.riskScore = calculateRiskScore(
              updated.expectancyScore,
              updated.impactMission,
              updated.impactOperational,
              updated.impactFinancial,
              updated.impactObligations
            )
          }
          return updated
        })

        set({
          assessment: {
            ...assessment,
            riskRegister: updatedRegister,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Treatment updates with auto-calculation
      updateTreatment: (safeguardId: string, data: Partial<RiskRegisterEntry>) => {
        const { assessment } = get()
        if (!assessment) return

        const updatedRegister = assessment.riskRegister.map((entry) => {
          if (entry.safeguardId !== safeguardId) return entry

          const updated = { ...entry, ...data }

          // Recalculate treatment expectancy if maturity was set
          if (updated.treatmentMaturityScore !== null) {
            updated.treatmentExpectancyScore = calculateExpectancy(
              updated.treatmentMaturityScore,
              updated.vcdbIndex
            )
          }

          // Recalculate treatment risk score if expectancy exists
          if (updated.treatmentExpectancyScore !== null) {
            updated.treatmentRiskScore = calculateRiskScore(
              updated.treatmentExpectancyScore,
              updated.treatmentImpactMission,
              updated.treatmentImpactOperational,
              updated.treatmentImpactFinancial,
              updated.treatmentImpactObligations
            )
          }

          return updated
        })

        set({
          assessment: {
            ...assessment,
            riskRegister: updatedRegister,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Full recalculation across all entries
      recalculateScores: () => {
        const { assessment } = get()
        if (!assessment) return

        const updatedRegister = assessment.riskRegister.map(recalculateEntry)

        set({
          assessment: {
            ...assessment,
            riskRegister: updatedRegister,
            updatedAt: new Date().toISOString(),
          },
        })
      },

      // Persistence -- save current assessment to its own localStorage key
      saveToLocalStorage: () => {
        const { assessment } = get()
        if (!assessment) return
        set({ isSaving: true })
        try {
          const data = { ...assessment, updatedAt: new Date().toISOString() }
          localStorage.setItem(`${STORAGE_PREFIX}${assessment.id}`, JSON.stringify(data))
          set({ assessment: data, isSaving: false })
        } catch {
          set({ isSaving: false })
        }
      },

      // List all saved assessments from localStorage
      listSavedAssessments: () => {
        const results: { id: string; name: string; ig: string; updatedAt: string }[] = []
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (!key || !key.startsWith(STORAGE_PREFIX)) continue
          // Skip the zustand persist key for the active assessment
          if (key === 'cisforge-ram-current') continue
          try {
            const raw = localStorage.getItem(key)
            if (!raw) continue
            const data = JSON.parse(raw) as RAMAssessment
            results.push({
              id: data.id,
              name: data.enterpriseParams.enterpriseName,
              ig: data.enterpriseParams.implementationGroup,
              updatedAt: data.updatedAt,
            })
          } catch {
            // Skip corrupted entries
          }
        }
        return results.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )
      },

      // Delete a saved assessment
      deleteAssessment: (id: string) => {
        localStorage.removeItem(`${STORAGE_PREFIX}${id}`)
        // If we just deleted the currently loaded assessment, clear state
        const { assessment } = get()
        if (assessment?.id === id) {
          set({ assessment: null, currentStep: 0 })
        }
      },

      // Export current assessment as JSON
      exportToJSON: () => {
        const { assessment } = get()
        if (!assessment) return '{}'
        return JSON.stringify(assessment, null, 2)
      },

      // Import assessment from JSON
      importFromJSON: (json: string) => {
        try {
          const assessment = JSON.parse(json) as RAMAssessment
          // Basic validation -- ensure required fields exist
          if (!assessment.id || !assessment.enterpriseParams || !assessment.riskRegister) {
            throw new Error('Invalid assessment data')
          }
          set({ assessment, currentStep: 0 })
        } catch {
          throw new Error('Failed to parse assessment JSON')
        }
      },
    }),
    {
      name: 'cisforge-ram-current',
      partialize: (state) => ({
        assessment: state.assessment,
        currentStep: state.currentStep,
      }),
    }
  )
)
