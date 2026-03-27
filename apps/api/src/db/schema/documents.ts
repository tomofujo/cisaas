import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { organisations, users } from './auth';

// =====================================================
// COMPANY PROFILES
// =====================================================

export const companyProfiles = pgTable(
  'company_profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    industry: varchar('industry', { length: 100 }).notNull(),
    employeeCount: integer('employee_count').notNull(),
    dataTypes: jsonb('data_types').notNull().default('[]'),
    regulatoryRequirements: jsonb('regulatory_requirements')
      .notNull()
      .default('[]'),
    itInfrastructure: text('it_infrastructure').notNull(),
    cloudProviders: jsonb('cloud_providers').notNull().default('[]'),
    securityBudget: varchar('security_budget', { length: 100 }),
    existingControls: jsonb('existing_controls').notNull().default('[]'),
    riskTolerance: varchar('risk_tolerance', { length: 50 })
      .notNull()
      .default('medium'),
    primaryObjectives: jsonb('primary_objectives').notNull().default('[]'),
    additionalContext: text('additional_context'),
    createdByUserId: uuid('created_by_user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    orgIdIdx: index('company_profiles_org_id_idx').on(table.organisationId),
    createdByIdx: index('company_profiles_created_by_idx').on(
      table.createdByUserId
    ),
    deletedAtIdx: index('company_profiles_deleted_at_idx').on(
      table.deletedAt
    ),
  })
);

// =====================================================
// ROLES AND RESPONSIBILITIES
// =====================================================

export const rolesResponsibilities = pgTable(
  'roles_responsibilities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    roles: jsonb('roles').notNull().default('[]'),
    createdByUserId: uuid('created_by_user_id')
      .notNull()
      .references(() => users.id),
    approvedByUserId: uuid('approved_by_user_id').references(() => users.id),
    approvedAt: timestamp('approved_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    orgIdIdx: index('roles_responsibilities_org_id_idx').on(
      table.organisationId
    ),
    createdByIdx: index('roles_responsibilities_created_by_idx').on(
      table.createdByUserId
    ),
    deletedAtIdx: index('roles_responsibilities_deleted_at_idx').on(
      table.deletedAt
    ),
  })
);

// =====================================================
// GENERATED DOCUMENTS
// =====================================================

export const generatedDocuments = pgTable(
  'generated_documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    documentType: varchar('document_type', { length: 100 }).notNull(),
    title: varchar('title', { length: 500 }).notNull(),
    content: text('content').notNull(),
    metadata: jsonb('metadata').notNull().default('{}'),
    status: varchar('status', { length: 50 }).notNull().default('draft'),
    version: integer('version').notNull().default(1),
    generatedByUserId: uuid('generated_by_user_id')
      .notNull()
      .references(() => users.id),
    approvedByUserId: uuid('approved_by_user_id').references(() => users.id),
    approvedAt: timestamp('approved_at'),
    publishedAt: timestamp('published_at'),
    nextReviewDate: timestamp('next_review_date'),
    relatedControlIds: jsonb('related_control_ids').notNull().default('[]'),
    relatedSafeguardIds: jsonb('related_safeguard_ids')
      .notNull()
      .default('[]'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    orgIdIdx: index('generated_documents_org_id_idx').on(
      table.organisationId
    ),
    documentTypeIdx: index('generated_documents_type_idx').on(
      table.documentType
    ),
    statusIdx: index('generated_documents_status_idx').on(table.status),
    generatedByIdx: index('generated_documents_generated_by_idx').on(
      table.generatedByUserId
    ),
    deletedAtIdx: index('generated_documents_deleted_at_idx').on(
      table.deletedAt
    ),
  })
);

// =====================================================
// DOCUMENT REVIEW COMMENTS
// =====================================================

export const documentReviewComments = pgTable(
  'document_review_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => generatedDocuments.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    content: text('content').notNull(),
    section: varchar('section', { length: 255 }),
    resolved: boolean('resolved').notNull().default(false),
    resolvedByUserId: uuid('resolved_by_user_id').references(() => users.id),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    documentIdIdx: index('doc_review_comments_document_id_idx').on(
      table.documentId
    ),
    userIdIdx: index('doc_review_comments_user_id_idx').on(table.userId),
    resolvedIdx: index('doc_review_comments_resolved_idx').on(table.resolved),
    deletedAtIdx: index('doc_review_comments_deleted_at_idx').on(
      table.deletedAt
    ),
  })
);

// =====================================================
// RELATIONS
// =====================================================

export const companyProfilesRelations = relations(
  companyProfiles,
  ({ one }) => ({
    organisation: one(organisations, {
      fields: [companyProfiles.organisationId],
      references: [organisations.id],
    }),
    createdBy: one(users, {
      fields: [companyProfiles.createdByUserId],
      references: [users.id],
    }),
  })
);

export const rolesResponsibilitiesRelations = relations(
  rolesResponsibilities,
  ({ one }) => ({
    organisation: one(organisations, {
      fields: [rolesResponsibilities.organisationId],
      references: [organisations.id],
    }),
    createdBy: one(users, {
      fields: [rolesResponsibilities.createdByUserId],
      references: [users.id],
    }),
    approvedBy: one(users, {
      fields: [rolesResponsibilities.approvedByUserId],
      references: [users.id],
    }),
  })
);

export const generatedDocumentsRelations = relations(
  generatedDocuments,
  ({ one, many }) => ({
    organisation: one(organisations, {
      fields: [generatedDocuments.organisationId],
      references: [organisations.id],
    }),
    generatedBy: one(users, {
      fields: [generatedDocuments.generatedByUserId],
      references: [users.id],
    }),
    approvedBy: one(users, {
      fields: [generatedDocuments.approvedByUserId],
      references: [users.id],
    }),
    reviewComments: many(documentReviewComments),
  })
);

export const documentReviewCommentsRelations = relations(
  documentReviewComments,
  ({ one }) => ({
    document: one(generatedDocuments, {
      fields: [documentReviewComments.documentId],
      references: [generatedDocuments.id],
    }),
    user: one(users, {
      fields: [documentReviewComments.userId],
      references: [users.id],
    }),
    resolvedBy: one(users, {
      fields: [documentReviewComments.resolvedByUserId],
      references: [users.id],
    }),
  })
);
