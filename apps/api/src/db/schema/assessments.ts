import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  numeric,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { organisations, users } from './auth';
import { cisSafeguards } from './cis';

// =====================================================
// ASSESSMENTS
// =====================================================

export const assessments = pgTable(
  'assessments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    targetImplementationGroup: varchar('target_implementation_group', {
      length: 10,
    })
      .notNull()
      .default('IG1'),
    status: varchar('status', { length: 50 }).notNull().default('draft'),
    startDate: timestamp('start_date'),
    targetCompletionDate: timestamp('target_completion_date'),
    completedAt: timestamp('completed_at'),
    createdByUserId: uuid('created_by_user_id')
      .notNull()
      .references(() => users.id),
    assignedToUserId: uuid('assigned_to_user_id').references(() => users.id),
    overallScore: numeric('overall_score', { precision: 5, scale: 2 }),
    ig1Score: numeric('ig1_score', { precision: 5, scale: 2 }),
    ig2Score: numeric('ig2_score', { precision: 5, scale: 2 }),
    ig3Score: numeric('ig3_score', { precision: 5, scale: 2 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    orgIdIdx: index('assessments_org_id_idx').on(table.organisationId),
    statusIdx: index('assessments_status_idx').on(table.status),
    createdByIdx: index('assessments_created_by_idx').on(
      table.createdByUserId
    ),
    assignedToIdx: index('assessments_assigned_to_idx').on(
      table.assignedToUserId
    ),
    deletedAtIdx: index('assessments_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// SAFEGUARD ASSESSMENTS
// =====================================================

export const safeguardAssessments = pgTable(
  'safeguard_assessments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    assessmentId: uuid('assessment_id')
      .notNull()
      .references(() => assessments.id, { onDelete: 'cascade' }),
    safeguardId: uuid('safeguard_id')
      .notNull()
      .references(() => cisSafeguards.id),
    status: varchar('status', { length: 50 })
      .notNull()
      .default('not_assessed'),
    score: numeric('score', { precision: 5, scale: 2 }),
    notes: text('notes'),
    remediationPlan: text('remediation_plan'),
    targetDate: timestamp('target_date'),
    assessedByUserId: uuid('assessed_by_user_id').references(() => users.id),
    assessedAt: timestamp('assessed_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    assessmentIdIdx: index('safeguard_assessments_assessment_id_idx').on(
      table.assessmentId
    ),
    safeguardIdIdx: index('safeguard_assessments_safeguard_id_idx').on(
      table.safeguardId
    ),
    statusIdx: index('safeguard_assessments_status_idx').on(table.status),
    assessedByIdx: index('safeguard_assessments_assessed_by_idx').on(
      table.assessedByUserId
    ),
    deletedAtIdx: index('safeguard_assessments_deleted_at_idx').on(
      table.deletedAt
    ),
  })
);

// =====================================================
// EVIDENCE
// =====================================================

export const evidence = pgTable(
  'evidence',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    safeguardAssessmentId: uuid('safeguard_assessment_id')
      .notNull()
      .references(() => safeguardAssessments.id, { onDelete: 'cascade' }),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    fileUrl: text('file_url').notNull(),
    fileType: varchar('file_type', { length: 100 }).notNull(),
    fileSize: integer('file_size').notNull(),
    description: text('description'),
    uploadedByUserId: uuid('uploaded_by_user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    safeguardAssessmentIdIdx: index('evidence_safeguard_assessment_id_idx').on(
      table.safeguardAssessmentId
    ),
    orgIdIdx: index('evidence_org_id_idx').on(table.organisationId),
    uploadedByIdx: index('evidence_uploaded_by_idx').on(
      table.uploadedByUserId
    ),
    deletedAtIdx: index('evidence_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// RELATIONS
// =====================================================

export const assessmentsRelations = relations(
  assessments,
  ({ one, many }) => ({
    organisation: one(organisations, {
      fields: [assessments.organisationId],
      references: [organisations.id],
    }),
    createdBy: one(users, {
      fields: [assessments.createdByUserId],
      references: [users.id],
    }),
    assignedTo: one(users, {
      fields: [assessments.assignedToUserId],
      references: [users.id],
    }),
    safeguardAssessments: many(safeguardAssessments),
  })
);

export const safeguardAssessmentsRelations = relations(
  safeguardAssessments,
  ({ one, many }) => ({
    assessment: one(assessments, {
      fields: [safeguardAssessments.assessmentId],
      references: [assessments.id],
    }),
    safeguard: one(cisSafeguards, {
      fields: [safeguardAssessments.safeguardId],
      references: [cisSafeguards.id],
    }),
    assessedBy: one(users, {
      fields: [safeguardAssessments.assessedByUserId],
      references: [users.id],
    }),
    evidence: many(evidence),
  })
);

export const evidenceRelations = relations(evidence, ({ one }) => ({
  safeguardAssessment: one(safeguardAssessments, {
    fields: [evidence.safeguardAssessmentId],
    references: [safeguardAssessments.id],
  }),
  organisation: one(organisations, {
    fields: [evidence.organisationId],
    references: [organisations.id],
  }),
  uploadedBy: one(users, {
    fields: [evidence.uploadedByUserId],
    references: [users.id],
  }),
}));
