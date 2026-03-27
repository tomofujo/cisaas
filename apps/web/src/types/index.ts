// ============================================================
// Core Domain Types for CISForge
// ============================================================

export type ImplementationGroup = 'IG1' | 'IG2' | 'IG3';
export type MaturityLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type SafeguardStatus = 'not_started' | 'in_progress' | 'implemented' | 'not_applicable';
export type EvidenceType = 'document' | 'screenshot' | 'config_export' | 'test_result' | 'link';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type DocumentStatus = 'draft' | 'review' | 'approved' | 'archived';
export type UserRole = 'owner' | 'admin' | 'analyst' | 'viewer';
export type Industry =
  | 'technology'
  | 'finance'
  | 'healthcare'
  | 'education'
  | 'government'
  | 'retail'
  | 'manufacturing'
  | 'energy'
  | 'other';

// ============================================================
// User & Auth Types
// ============================================================

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
  organisationId: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Session {
  token: string;
  expiresAt: string;
  user: User;
}

// ============================================================
// Organisation Types
// ============================================================

export interface Organisation {
  id: string;
  name: string;
  industry: Industry;
  size: 'small' | 'medium' | 'large' | 'enterprise';
  country: string;
  implementationGroup: ImplementationGroup;
  regulatoryFrameworks: string[];
  technologyStack: TechnologyStack;
  createdAt: string;
  updatedAt: string;
  logoUrl?: string;
}

export interface TechnologyStack {
  identityProvider?: string;
  endpointProtection?: string;
  emailSecurity?: string;
  cloudProviders: string[];
  siem?: string;
  mfa?: string;
  other: string[];
}

export interface OrganisationMember {
  id: string;
  userId: string;
  organisationId: string;
  user: User;
  role: UserRole;
  joinedAt: string;
}

// ============================================================
// CIS Controls Types
// ============================================================

export interface CISControl {
  id: number;
  title: string;
  description: string;
  implementationGroups: ImplementationGroup[];
  safeguards: CISSafeguard[];
  category: 'basic' | 'foundational' | 'organizational';
}

export interface CISSafeguard {
  id: string; // e.g. "1.1", "1.2"
  controlId: number;
  title: string;
  description: string;
  implementationGroup: ImplementationGroup;
  assetType: string;
  securityFunction: 'identify' | 'protect' | 'detect' | 'respond' | 'recover';
}

// ============================================================
// Assessment Types
// ============================================================

export interface Assessment {
  id: string;
  organisationId: string;
  name: string;
  description?: string;
  status: 'not_started' | 'in_progress' | 'completed';
  implementationGroup: ImplementationGroup;
  overallScore: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  createdBy: string;
  safeguardAssessments: SafeguardAssessment[];
}

export interface SafeguardAssessment {
  id: string;
  assessmentId: string;
  safeguardId: string;
  safeguard: CISSafeguard;
  status: SafeguardStatus;
  maturityLevel: MaturityLevel;
  notes?: string;
  evidence: Evidence[];
  assignedTo?: string;
  dueDate?: string;
  updatedAt: string;
  aiRecommendation?: AIRecommendation;
}

export interface Evidence {
  id: string;
  safeguardAssessmentId: string;
  type: EvidenceType;
  name: string;
  description?: string;
  url?: string;
  fileSize?: number;
  mimeType?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface AIRecommendation {
  id: string;
  safeguardId: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  estimatedEffort: string;
  references: string[];
  generatedAt: string;
}

// ============================================================
// Document Types
// ============================================================

export interface Document {
  id: string;
  organisationId: string;
  title: string;
  content: string;
  status: DocumentStatus;
  templateId?: string;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  version: number;
  versions: DocumentVersion[];
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  version: number;
  content: string;
  createdBy: string;
  createdAt: string;
  changeNote?: string;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
  category: string;
  tags: string[];
}

// ============================================================
// Project Types
// ============================================================

export interface Project {
  id: string;
  organisationId: string;
  name: string;
  description?: string;
  status: 'planning' | 'active' | 'on_hold' | 'completed';
  startDate?: string;
  dueDate?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  tasks: Task[];
  members: string[];
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo?: string;
  dueDate?: string;
  safeguardId?: string;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  order: number;
}

// ============================================================
// Notification Types
// ============================================================

export interface Notification {
  id: string;
  userId: string;
  type: 'assessment_update' | 'task_assigned' | 'document_approved' | 'comment' | 'alert';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
  metadata?: Record<string, string | number | boolean>;
}

// ============================================================
// Report Types
// ============================================================

export interface ComplianceScore {
  controlId: number;
  controlTitle: string;
  score: number;
  implementedCount: number;
  totalCount: number;
  maturityLevel: MaturityLevel;
}

export interface ComplianceTrend {
  date: string;
  overallScore: number;
  ig1Score: number;
  ig2Score: number;
  ig3Score: number;
}

export interface GapAnalysis {
  safeguardId: string;
  safeguardTitle: string;
  controlId: number;
  currentMaturity: MaturityLevel;
  targetMaturity: MaturityLevel;
  gap: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimatedEffort: string;
}

// ============================================================
// Chat / AI Types
// ============================================================

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  metadata?: {
    safeguardId?: string;
    controlId?: number;
    citations?: string[];
  };
}

export interface ChatSession {
  id: string;
  organisationId: string;
  userId: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Onboarding Types
// ============================================================

export interface OnboardingData {
  step: number;
  organisation: Partial<Organisation>;
  technologyStack: Partial<TechnologyStack>;
  implementationGroup?: ImplementationGroup;
  roles: string[];
  regulatoryFrameworks: string[];
  assessmentApproach: 'fresh' | 'import';
  csvFile?: File;
}
