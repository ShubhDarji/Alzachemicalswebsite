import { pgTable, text, integer, boolean, bigint } from 'drizzle-orm/pg-core';

// Timestamps are ISO strings and follow-up dates are YYYY-MM-DD strings: the app compares them as text.
export const users = pgTable('users', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['admin', 'sales'] }).notNull().default('sales'),
  active: boolean('active').notNull().default(true),
  createdAt: text('created_at').notNull(),
  /** Base32 TOTP secret; empty = two-factor sign-in is off. */
  totpSecret: text('totp_secret').notNull().default(''),
  /** Last accepted 30-second step, so a code cannot be used twice. */
  totpLastStep: bigint('totp_last_step', { mode: 'number' }).notNull().default(0),
});

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: integer('user_id').notNull(),
  expiresAt: bigint('expires_at', { mode: 'number' }).notNull(), // ms epoch
});

export const categories = pgTable('categories', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  summary: text('summary').notNull().default(''),
  image: text('image').notNull().default(''),
  sort: integer('sort').notNull().default(0),
});

export const products = pgTable('products', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  categoryId: integer('category_id').notNull(),
  summary: text('summary').notNull().default(''),
  description: text('description').notNull().default(''),
  packSizes: text('pack_sizes').notNull().default(''), // comma separated, e.g. "500 ml, 5 L, 50 L can"
  image: text('image').notNull().default(''),
  sort: integer('sort').notNull().default(0),
  published: boolean('published').notNull().default(true),
});

export const industries = pgTable('industries', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  summary: text('summary').notNull().default(''),
  description: text('description').notNull().default(''),
  image: text('image').notNull().default(''),
  sort: integer('sort').notNull().default(0),
});

export const LEAD_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const leads = pgTable('leads', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  createdAt: text('created_at').notNull(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  company: text('company').notNull(),
  city: text('city').notNull(),
  interest: text('interest').notNull().default(''), // product or category the lead came from
  message: text('message').notNull().default(''),
  source: text('source').notNull().default(''), // page + button, e.g. "product:<slug>"
  status: text('status', { enum: LEAD_STATUSES }).notNull().default('new'),
  notes: text('notes').notNull().default(''),
  assignedTo: integer('assigned_to'),
  followUpAt: text('follow_up_at'), // YYYY-MM-DD
  updatedAt: text('updated_at').notNull(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(), // JSON
});

// Visual page builder (Puck). draft/published hold Puck JSON; '' means none yet.
export const pages = pgTable('pages', {
  slug: text('slug').primaryKey(),
  title: text('title').notNull(),
  draft: text('draft').notNull().default(''),
  published: text('published').notNull().default(''),
  updatedAt: text('updated_at').notNull(),
});
