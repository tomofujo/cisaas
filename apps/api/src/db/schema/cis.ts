import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// =====================================================
// CIS CONTROLS
// =====================================================

export const cisControls = pgTable(
  'cis_controls',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    controlNumber: integer('control_number').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description').notNull(),
    why: text('why').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    controlNumberIdx: uniqueIndex('cis_controls_number_idx').on(
      table.controlNumber
    ),
    deletedAtIdx: index('cis_controls_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// CIS SAFEGUARDS
// =====================================================

export const cisSafeguards = pgTable(
  'cis_safeguards',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    controlId: uuid('control_id')
      .notNull()
      .references(() => cisControls.id, { onDelete: 'cascade' }),
    safeguardNumber: varchar('safeguard_number', { length: 20 }).notNull(),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description').notNull(),
    assetType: varchar('asset_type', { length: 100 }).notNull(),
    securityFunction: varchar('security_function', { length: 100 }).notNull(),
    implementationGroup1: boolean('implementation_group_1')
      .notNull()
      .default(false),
    implementationGroup2: boolean('implementation_group_2')
      .notNull()
      .default(false),
    implementationGroup3: boolean('implementation_group_3')
      .notNull()
      .default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at'),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    safeguardNumberIdx: uniqueIndex('cis_safeguards_number_idx').on(
      table.safeguardNumber
    ),
    controlIdIdx: index('cis_safeguards_control_id_idx').on(table.controlId),
    ig1Idx: index('cis_safeguards_ig1_idx').on(table.implementationGroup1),
    ig2Idx: index('cis_safeguards_ig2_idx').on(table.implementationGroup2),
    ig3Idx: index('cis_safeguards_ig3_idx').on(table.implementationGroup3),
    deletedAtIdx: index('cis_safeguards_deleted_at_idx').on(table.deletedAt),
  })
);

// =====================================================
// RELATIONS
// =====================================================

export const cisControlsRelations = relations(cisControls, ({ many }) => ({
  safeguards: many(cisSafeguards),
}));

export const cisSafeguardsRelations = relations(cisSafeguards, ({ one }) => ({
  control: one(cisControls, {
    fields: [cisSafeguards.controlId],
    references: [cisControls.id],
  }),
}));
