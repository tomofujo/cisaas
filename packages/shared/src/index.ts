// CISForge Shared Types Package
// Shared TypeScript types for use across all packages

// =====================================================
// ENUMS
// =====================================================

export type UserRole = 'owner' | 'admin' | 'manager' | 'analyst' | 'viewer';

export type ImplementationGroup = 'IG1' | 'IG2' | 'IG3';

export type AssessmentStatus =
  | 'draft'
  | 'in_progress'
  | 'under_review'
  | 'completed'
  | 'archived';

export type SafeguardStatus =
  | 'not_assessed'
  | 'not_applicable'
  | 'planned'
  | 'partially_implemented'
  | 'fully_implemented';

export type DocumentType =
  | 'policy'
  | 'procedure'
  | 'standard'
  | 'guideline'
  | 'report'
  | 'company_profile'
  | 'roles_responsibilities';

export type DocumentStatus =
  | 'draft'
  | 'under_review'
  | 'approved'
  | 'published'
  | 'archived';

export type TaskStatus =
  | 'backlog'
  | 'todo'
  | 'in_progress'
  | 'in_review'
  | 'done'
  | 'cancelled';

export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';

export type NotificationType =
  | 'task_assigned'
  | 'task_updated'
  | 'comment_added'
  | 'assessment_completed'
  | 'document_published'
  | 'document_review_requested'
  | 'invitation_received'
  | 'reminder';

export type AuditAction =
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'login'
  | 'logout'
  | 'invite'
  | 'export'
  | 'generate_ai';

// =====================================================
// ORGANISATION TYPES
// =====================================================

export interface Organisation {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  industry?: string | null;
  employeeCount?: number | null;
  primaryContactEmail?: string | null;
  subscriptionTier: 'free' | 'starter' | 'professional' | 'enterprise';
  subscriptionStatus: 'active' | 'inactive' | 'trial' | 'cancelled';
  trialEndsAt?: Date | null;
  settings: OrganisationSettings;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface OrganisationSettings {
  defaultImplementationGroup?: ImplementationGroup;
  enableAiFeatures?: boolean;
  notificationPreferences?: {
    emailDigest?: boolean;
    taskAssignments?: boolean;
    documentUpdates?: boolean;
  };
  branding?: {
    primaryColor?: string;
    secondaryColor?: string;
  };
}

// =====================================================
// USER TYPES
// =====================================================

export interface User {
  id: string;
  organisationId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  role: UserRole;
  jobTitle?: string | null;
  department?: string | null;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface UserWithOrg extends User {
  organisation: Organisation;
}

export interface Invitation {
  id: string;
  organisationId: string;
  email: string;
  role: UserRole;
  invitedByUserId: string;
  token: string;
  expiresAt: Date;
  acceptedAt?: Date | null;
  createdAt: Date;
}

// =====================================================
// CIS CONTROLS TYPES
// =====================================================

export interface CisControl {
  id: string;
  controlNumber: number;
  title: string;
  description: string;
  why: string;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface CisSafeguard {
  id: string;
  controlId: string;
  safeguardNumber: string;
  title: string;
  description: string;
  assetType: string;
  securityFunction: string;
  implementationGroup1: boolean;
  implementationGroup2: boolean;
  implementationGroup3: boolean;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface CisControlWithSafeguards extends CisControl {
  safeguards: CisSafeguard[];
}

// =====================================================
// ASSESSMENT TYPES
// =====================================================

export interface Assessment {
  id: string;
  organisationId: string;
  name: string;
  description?: string | null;
  targetImplementationGroup: ImplementationGroup;
  status: AssessmentStatus;
  startDate?: Date | null;
  targetCompletionDate?: Date | null;
  completedAt?: Date | null;
  createdByUserId: string;
  assignedToUserId?: string | null;
  overallScore?: number | null;
  ig1Score?: number | null;
  ig2Score?: number | null;
  ig3Score?: number | null;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface SafeguardAssessment {
  id: string;
  assessmentId: string;
  safeguardId: string;
  status: SafeguardStatus;
  score?: number | null;
  notes?: string | null;
  remediationPlan?: string | null;
  targetDate?: Date | null;
  assessedByUserId?: string | null;
  assessedAt?: Date | null;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface Evidence {
  id: string;
  safeguardAssessmentId: string;
  organisationId: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  description?: string | null;
  uploadedByUserId: string;
  createdAt: Date;
}

export interface AssessmentSummary {
  totalSafeguards: number;
  assessed: number;
  notApplicable: number;
  planned: number;
  partiallyImplemented: number;
  fullyImplemented: number;
  notAssessed: number;
  overallScore: number;
  ig1Score: number;
  ig2Score: number;
  ig3Score: number;
}

// =====================================================
// DOCUMENT TYPES
// =====================================================

export interface CompanyProfile {
  id: string;
  organisationId: string;
  industry: string;
  employeeCount: number;
  dataTypes: string[];
  regulatoryRequirements: string[];
  itInfrastructure: string;
  cloudProviders: string[];
  securityBudget?: string | null;
  existingControls: string[];
  riskTolerance: 'low' | 'medium' | 'high';
  primaryObjectives: string[];
  additionalContext?: string | null;
  createdByUserId: string;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface RolesResponsibilities {
  id: string;
  organisationId: string;
  roles: RoleDefinition[];
  createdByUserId: string;
  approvedByUserId?: string | null;
  approvedAt?: Date | null;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface RoleDefinition {
  roleName: string;
  description: string;
  responsibilities: string[];
  cisControlOwnership: number[];
  reportingTo?: string;
}

export interface GeneratedDocument {
  id: string;
  organisationId: string;
  documentType: DocumentType;
  title: string;
  content: string;
  metadata: DocumentMetadata;
  status: DocumentStatus;
  version: number;
  generatedByUserId: string;
  approvedByUserId?: string | null;
  approvedAt?: Date | null;
  publishedAt?: Date | null;
  nextReviewDate?: Date | null;
  relatedControlIds: string[];
  relatedSafeguardIds: string[];
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface DocumentMetadata {
  aiModel?: string;
  promptVersion?: string;
  generationTimeMs?: number;
  wordCount?: number;
  customizations?: Record<string, unknown>;
}

export interface DocumentReviewComment {
  id: string;
  documentId: string;
  userId: string;
  content: string;
  section?: string | null;
  resolved: boolean;
  resolvedByUserId?: string | null;
  resolvedAt?: Date | null;
  createdAt: Date;
  updatedAt?: Date | null;
}

// =====================================================
// PROJECT TYPES
// =====================================================

export interface Project {
  id: string;
  organisationId: string;
  assessmentId?: string | null;
  name: string;
  description?: string | null;
  status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
  priority: TaskPriority;
  startDate?: Date | null;
  targetCompletionDate?: Date | null;
  completedAt?: Date | null;
  ownerId: string;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface Task {
  id: string;
  projectId: string;
  organisationId: string;
  safeguardId?: string | null;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: string | null;
  reporterId: string;
  dueDate?: Date | null;
  completedAt?: Date | null;
  estimatedHours?: number | null;
  actualHours?: number | null;
  tags: string[];
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface TaskComment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: Date;
  updatedAt?: Date | null;
}

export interface TaskActivityLog {
  id: string;
  taskId: string;
  userId: string;
  action: string;
  oldValue?: string | null;
  newValue?: string | null;
  createdAt: Date;
}

// =====================================================
// NOTIFICATION TYPES
// =====================================================

export interface Notification {
  id: string;
  organisationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  readAt?: Date | null;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
}

// =====================================================
// API TYPES
// =====================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}

// =====================================================
// AUTH TYPES
// =====================================================

export interface AuthTokenPayload {
  userId: string;
  organisationId: string;
  email: string;
  role: UserRole;
  sessionId: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  organisationName: string;
  organisationSlug?: string;
}

export interface AuthResponse {
  user: User;
  organisation: Organisation;
  token: string;
}

// =====================================================
// AI TYPES
// =====================================================

export interface PolicyGenerationRequest {
  organisationId: string;
  controlIds: string[];
  documentType: DocumentType;
  companyProfileId: string;
  customInstructions?: string;
  tone?: 'formal' | 'technical' | 'accessible';
  includeRolesResponsibilities?: boolean;
}

export interface PolicyGenerationResponse {
  documentId: string;
  title: string;
  content: string;
  generationTimeMs: number;
}

export interface AiRecommendation {
  safeguardId: string;
  priority: TaskPriority;
  recommendation: string;
  implementationSteps: string[];
  estimatedEffort: string;
  resources: string[];
}

// =====================================================
// AUDIT TYPES
// =====================================================

export interface AuditLog {
  id: string;
  organisationId: string;
  userId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  changes?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date;
}

// =====================================================
// SCORING TYPES
// =====================================================

export interface ComplianceScore {
  organisationId: string;
  assessmentId: string;
  overall: number;
  byControl: ControlScore[];
  byImplementationGroup: {
    ig1: number;
    ig2: number;
    ig3: number;
  };
  trend?: ScoreTrend[];
}

export interface ControlScore {
  controlId: string;
  controlNumber: number;
  title: string;
  score: number;
  safeguardsTotal: number;
  safeguardsCompleted: number;
}

export interface ScoreTrend {
  date: Date;
  score: number;
}

// =====================================================
// FILTER AND QUERY TYPES
// =====================================================

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface AssessmentFilters extends PaginationParams {
  status?: AssessmentStatus;
  targetImplementationGroup?: ImplementationGroup;
  assignedToUserId?: string;
}

export interface TaskFilters extends PaginationParams {
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  projectId?: string;
  safeguardId?: string;
}

export interface DocumentFilters extends PaginationParams {
  status?: DocumentStatus;
  documentType?: DocumentType;
  relatedControlId?: string;
}
