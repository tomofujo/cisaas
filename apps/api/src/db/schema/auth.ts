import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// =====================================================
// ORGANISATIONS
// =====================================================

export const organisations = pgTable(
  'organisations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    logoUrl: text('logo_url'),
    industry: varchar('industry', { length: 100 }),
    employeeCount: integer('employee_count'),
    primaryContactEmail: varchar('primary_contact_email', { length: 255 }),
    subscriptionTier: varchar('subscription_tier', { length: 50 })
      .notNull()
      .default('free'),
    subscriptionStatus: varchar('subscription_status', { length: 50 })
      .notNull()
      .default('trial'),
    trialEndsAt: timestamp('trial_ends_at'),
    settings: jsonb('settings').notNull().default('{}'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    slugIdx: uniqueIndex('organisations_slug_idx').on(table.slug),
    nameIdx: index('organisations_name_idx').on(table.name),
    deletedAtIdx: index('organisations_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// USERS
// =====================================================

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: text('password_hash').notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    avatarUrl: text('avatar_url'),
    role: varchar('role', { length: 50 }).notNull().default('viewer'),
    jobTitle: varchar('job_title', { length: 255 }),
    department: varchar('department', { length: 255 }),
    isActive: boolean('is_active').notNull().default(true),
    emailVerified: boolean('email_verified').notNull().default(false),
    emailVerificationToken: text('email_verification_token'),
    passwordResetToken: text('password_reset_token'),
    passwordResetExpiresAt: timestamp('password_reset_expires_at'),
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    emailOrgIdx: uniqueIndex('users_email_org_idx').on(
      table.email,
      table.organisationId
    ),
    orgIdIdx: index('users_org_id_idx').on(table.organisationId),
    emailIdx: index('users_email_idx').on(table.email),
    deletedAtIdx: index('users_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// SESSIONS
// =====================================================

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    token: text('token').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
  },
  (table) => ({
    tokenIdx: uniqueIndex('sessions_token_idx').on(table.token),
    userIdIdx: index('sessions_user_id_idx').on(table.userId),
    expiresAtIdx: index('sessions_expires_at_idx').on(table.expiresAt),
  })
);

// =====================================================
// INVITATIONS
// =====================================================

export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 255 }).notNull(),
    role: varchar('role', { length: 50 }).notNull().default('viewer'),
    invitedByUserId: uuid('invited_by_user_id')
      .notNull()
      .references(() => users.id),
    token: text('token').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    acceptedAt: timestamp('accepted_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    tokenIdx: uniqueIndex('invitations_token_idx').on(table.token),
    orgEmailIdx: index('invitations_org_email_idx').on(
      table.organisationId,
      table.email
    ),
    expiresAtIdx: index('invitations_expires_at_idx').on(table.expiresAt),
  })
);

// =====================================================
// AUDIT LOG
// =====================================================

export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: uuid('entity_id'),
    changes: jsonb('changes'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    orgIdIdx: index('audit_log_org_id_idx').on(table.organisationId),
    userIdIdx: index('audit_log_user_id_idx').on(table.userId),
    entityIdx: index('audit_log_entity_idx').on(
      table.entityType,
      table.entityId
    ),
    createdAtIdx: index('audit_log_created_at_idx').on(table.createdAt),
    actionIdx: index('audit_log_action_idx').on(table.action),
  })
);

// =====================================================
// RELATIONS
// =====================================================

export const organisationsRelations = relations(
  organisations,
  ({ many }) => ({
    users: many(users),
    invitations: many(invitations),
    auditLogs: many(auditLog),
    sessions: many(sessions),
  })
);

export const usersRelations = relations(users, ({ one, many }) => ({
  organisation: one(organisations, {
    fields: [users.organisationId],
    references: [organisations.id],
  }),
  sessions: many(sessions),
  invitationsSent: many(invitations),
  auditLogs: many(auditLog),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
  organisation: one(organisations, {
    fields: [sessions.organisationId],
    references: [organisations.id],
  }),
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
  organisation: one(organisations, {
    fields: [invitations.organisationId],
    references: [organisations.id],
  }),
  invitedBy: one(users, {
    fields: [invitations.invitedByUserId],
    references: [users.id],
  }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  organisation: one(organisations, {
    fields: [auditLog.organisationId],
    references: [organisations.id],
  }),
  user: one(users, {
    fields: [auditLog.userId],
    references: [users.id],
  }),
}));
