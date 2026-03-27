import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  numeric,
  timestamp,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { organisations, users } from './auth';
import { cisSafeguards } from './cis';
import { assessments } from './assessments';

// =====================================================
// PROJECTS
// =====================================================

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    assessmentId: uuid('assessment_id').references(() => assessments.id, {
      onDelete: 'set null',
    }),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 50 }).notNull().default('planning'),
    priority: varchar('priority', { length: 50 }).notNull().default('medium'),
    startDate: timestamp('start_date'),
    targetCompletionDate: timestamp('target_completion_date'),
    completedAt: timestamp('completed_at'),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    orgIdIdx: index('projects_org_id_idx').on(table.organisationId),
    statusIdx: index('projects_status_idx').on(table.status),
    ownerIdIdx: index('projects_owner_id_idx').on(table.ownerId),
    assessmentIdIdx: index('projects_assessment_id_idx').on(
      table.assessmentId
    ),
    deletedAtIdx: index('projects_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// TASKS
// =====================================================

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    safeguardId: uuid('safeguard_id').references(() => cisSafeguards.id, {
      onDelete: 'set null',
    }),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 50 }).notNull().default('backlog'),
    priority: varchar('priority', { length: 50 }).notNull().default('medium'),
    assigneeId: uuid('assignee_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id),
    dueDate: timestamp('due_date'),
    completedAt: timestamp('completed_at'),
    estimatedHours: numeric('estimated_hours', { precision: 6, scale: 2 }),
    actualHours: numeric('actual_hours', { precision: 6, scale: 2 }),
    tags: jsonb('tags').notNull().default('[]'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    projectIdIdx: index('tasks_project_id_idx').on(table.projectId),
    orgIdIdx: index('tasks_org_id_idx').on(table.organisationId),
    assigneeIdIdx: index('tasks_assignee_id_idx').on(table.assigneeId),
    reporterIdIdx: index('tasks_reporter_id_idx').on(table.reporterId),
    statusIdx: index('tasks_status_idx').on(table.status),
    priorityIdx: index('tasks_priority_idx').on(table.priority),
    safeguardIdIdx: index('tasks_safeguard_id_idx').on(table.safeguardId),
    dueDateIdx: index('tasks_due_date_idx').on(table.dueDate),
    deletedAtIdx: index('tasks_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// TASK COMMENTS
// =====================================================

export const taskComments = pgTable(
  'task_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    taskIdIdx: index('task_comments_task_id_idx').on(table.taskId),
    userIdIdx: index('task_comments_user_id_idx').on(table.userId),
    deletedAtIdx: index('task_comments_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// TASK ACTIVITY LOG
// =====================================================

export const taskActivityLog = pgTable(
  'task_activity_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    action: varchar('action', { length: 100 }).notNull(),
    oldValue: text('old_value'),
    newValue: text('new_value'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    taskIdIdx: index('task_activity_log_task_id_idx').on(table.taskId),
    userIdIdx: index('task_activity_log_user_id_idx').on(table.userId),
    actionIdx: index('task_activity_log_action_idx').on(table.action),
    createdAtIdx: index('task_activity_log_created_at_idx').on(
      table.createdAt
    ),
  })
);

// =====================================================
// NOTIFICATIONS
// =====================================================

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 100 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    message: text('message').notNull(),
    isRead: boolean('is_read').notNull().default(false),
    readAt: timestamp('read_at'),
    entityType: varchar('entity_type', { length: 100 }),
    entityId: uuid('entity_id'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    orgIdIdx: index('notifications_org_id_idx').on(table.organisationId),
    userIdIdx: index('notifications_user_id_idx').on(table.userId),
    isReadIdx: index('notifications_is_read_idx').on(table.isRead),
    typeIdx: index('notifications_type_idx').on(table.type),
    createdAtIdx: index('notifications_created_at_idx').on(table.createdAt),
  })
);

// =====================================================
// RELATIONS
// =====================================================

export const projectsRelations = relations(projects, ({ one, many }) => ({
  organisation: one(organisations, {
    fields: [projects.organisationId],
    references: [organisations.id],
  }),
  assessment: one(assessments, {
    fields: [projects.assessmentId],
    references: [assessments.id],
  }),
  owner: one(users, {
    fields: [projects.ownerId],
    references: [users.id],
  }),
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  organisation: one(organisations, {
    fields: [tasks.organisationId],
    references: [organisations.id],
  }),
  safeguard: one(cisSafeguards, {
    fields: [tasks.safeguardId],
    references: [cisSafeguards.id],
  }),
  assignee: one(users, {
    fields: [tasks.assigneeId],
    references: [users.id],
  }),
  reporter: one(users, {
    fields: [tasks.reporterId],
    references: [users.id],
  }),
  comments: many(taskComments),
  activityLog: many(taskActivityLog),
}));

export const taskCommentsRelations = relations(taskComments, ({ one }) => ({
  task: one(tasks, {
    fields: [taskComments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [taskComments.userId],
    references: [users.id],
  }),
}));

export const taskActivityLogRelations = relations(
  taskActivityLog,
  ({ one }) => ({
    task: one(tasks, {
      fields: [taskActivityLog.taskId],
      references: [tasks.id],
    }),
    user: one(users, {
      fields: [taskActivityLog.userId],
      references: [users.id],
    }),
  })
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  organisation: one(organisations, {
    fields: [notifications.organisationId],
    references: [organisations.id],
  }),
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));
