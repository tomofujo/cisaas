// Asset classes used in CIS RAM
export type RAMAssetClass = 'Devices' | 'Software' | 'Data' | 'Network' | 'Users' | 'Documentation'

// NIST CSF Functions
export type NistFunction = 'Identify' | 'Protect' | 'Detect' | 'Respond' | 'Recover' | 'Govern'

// Risk treatment options
export type RiskTreatmentOption = 'Accept' | 'Reduce' | ''

// Implementation quarter
export type ImplementationQuarter = 'Q1' | 'Q2' | 'Q3' | 'Q4' | ''

// Impact level (1-5)
export type ImpactLevel = 1 | 2 | 3 | 4 | 5

// Maturity score for RAM (1-5, not 0-5 like the existing app)
export type RAMMaturityScore = 1 | 2 | 3 | 4 | 5

// Enterprise parameters collected at setup
export interface RAMEnterpriseParams {
  enterpriseName: string
  scope: string
  lastCompleted: string // ISO date
  implementationGroup: 'IG1' | 'IG2' | 'IG3'
}

// Impact criteria - 4 categories, 5 levels each
export interface ImpactCriteriaLevel {
  level: ImpactLevel
  label: string // 'Negligible' | 'Acceptable' | 'Unacceptable' | 'High' | 'Catastrophic'
  description: string // User-customizable text
}

export interface ImpactCriteria {
  mission: ImpactCriteriaLevel[]
  operationalObjectives: ImpactCriteriaLevel[]
  financialObjectives: ImpactCriteriaLevel[] // Optional - can be empty
  obligations: ImpactCriteriaLevel[]
}

// Inherent risk per asset class (IG2/IG3 only)
export interface InherentRiskEntry {
  assetClass: RAMAssetClass
  missionImpact: ImpactLevel
  operationalImpact: ImpactLevel
  financialImpact: ImpactLevel | null
  obligationsImpact: ImpactLevel
}

// Per-safeguard risk register entry
export interface RiskRegisterEntry {
  safeguardId: string // e.g. "1.1"
  safeguardTitle: string
  controlId: number
  assetClass: RAMAssetClass
  assetName: string
  ig1: boolean
  ig2: boolean
  ig3: boolean
  nistFunction: NistFunction
  vcdbIndex: number // 1, 2, or 4

  // Risk Analysis (user inputs)
  ourImplementation: string
  evidenceOfImplementation: string
  vulnerabilities: string
  safeguardMaturityScore: RAMMaturityScore | null

  // Auto-calculated
  expectancyScore: number | null

  // Impact scores (user inputs)
  impactMission: ImpactLevel | null
  impactOperational: ImpactLevel | null
  impactFinancial: ImpactLevel | null
  impactObligations: ImpactLevel | null

  // Auto-calculated
  riskScore: number | null

  // Risk Treatment (optional)
  treatmentOption: RiskTreatmentOption
  treatmentSafeguardId: string
  treatmentSafeguardTitle: string
  plannedImplementation: string
  treatmentMaturityScore: RAMMaturityScore | null
  treatmentExpectancyScore: number | null
  treatmentImpactMission: ImpactLevel | null
  treatmentImpactOperational: ImpactLevel | null
  treatmentImpactFinancial: ImpactLevel | null
  treatmentImpactObligations: ImpactLevel | null
  treatmentRiskScore: number | null
  reasonableAndAcceptable: boolean | null
  treatmentCost: number | null
  implementationQuarter: ImplementationQuarter
  implementationYear: number | null
}

// Full RAM assessment
export interface RAMAssessment {
  id: string
  enterpriseParams: RAMEnterpriseParams
  impactCriteria: ImpactCriteria
  acceptableRiskThreshold: number
  inherentRisk: InherentRiskEntry[]
  riskRegister: RiskRegisterEntry[]
  createdAt: string
  updatedAt: string
}

// Risk level color
export type RiskLevel = 'green' | 'yellow' | 'red'
