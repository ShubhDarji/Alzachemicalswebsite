import 'server-only';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import bcrypt from 'bcryptjs';
import * as schema from './schema';
import { defaultSettings } from '@/lib/site-settings';

// Postgres everywhere: Neon in production (use its POOLED connection string), a local Postgres in development.
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set. Use your Neon pooled connection string, or a local Postgres URL.');
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname); // local Postgres has no TLS

const g = globalThis as unknown as { __alzaSql?: postgres.Sql; __alzaReady?: Promise<void> };
// prepare:false is required behind Neon's PgBouncer pooler (transaction mode). Small pool for serverless.
const client = g.__alzaSql ?? postgres(url, { onnotice: () => {}, prepare: false, max: process.env.VERCEL ? 1 : 5, ssl: isLocal ? false : 'require' });
g.__alzaSql = client;

export const db = drizzle(client, { schema });

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'sales', active BOOLEAN NOT NULL DEFAULT TRUE, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at BIGINT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS categories (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS products (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category_id INTEGER NOT NULL, summary TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', pack_sizes TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, published BOOLEAN NOT NULL DEFAULT TRUE)`,
  `CREATE TABLE IF NOT EXISTS industries (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS leads (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, created_at TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, company TEXT NOT NULL, city TEXT NOT NULL, interest TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new', notes TEXT NOT NULL DEFAULT '', assigned_to INTEGER, follow_up_at TEXT, updated_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS leads_created ON leads (created_at)`,
  `CREATE INDEX IF NOT EXISTS sessions_expires ON sessions (expires_at)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at BIGINT NOT NULL)`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_last_step BIGINT NOT NULL DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS pages (slug TEXT PRIMARY KEY, title TEXT NOT NULL, draft TEXT NOT NULL DEFAULT '', published TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL)`,
];

async function init() {
  // One instance at a time (advisory lock), and every insert is idempotent, so parallel cold starts are safe.
  await client.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(727274)`;
    for (const s of DDL) await tx.unsafe(s);
    const now = new Date().toISOString();

    const [{ n: userCount }] = await tx<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM users`;
    if (userCount === 0) {
      const prod = process.env.NODE_ENV === 'production';
      const email = process.env.ADMIN_EMAIL || (prod ? '' : 'admin@alza.local');
      const pass = process.env.ADMIN_PASSWORD || (prod ? '' : 'admin123');
      if (email && pass) {
        await tx`INSERT INTO users (email, name, password_hash, role, active, created_at)
          VALUES (${email.toLowerCase()}, 'Owner', ${await bcrypt.hash(pass, 12)}, 'admin', TRUE, ${now}) ON CONFLICT (email) DO NOTHING`;
      }
    }

    await tx`INSERT INTO settings (key, value) VALUES ('site', ${JSON.stringify(defaultSettings)}) ON CONFLICT (key) DO NOTHING`;

    const [{ n: catCount }] = await tx<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM categories`;
    if (catCount > 0) return;

    const cats: [string, string, string][] = [
      ['laboratory-chemicals', 'Laboratory and teaching chemicals', 'Reagents and lab chemicals for schools, colleges, hospitals and testing labs.'],
      ['water-treatment-chemicals', 'Water treatment chemicals', 'Chemicals for ETPs, STPs, cooling towers and drinking water treatment.'],
      ['detergent-cleaning-chemicals', 'Detergent and cleaning chemicals', 'Raw materials and concentrates for detergent, soap and cleaning product makers.'],
    ];
    const catId: Record<number, number> = {};
    for (const [i, [slug, name, summary]] of cats.entries()) {
      const [row] = await tx<{ id: number }[]>`INSERT INTO categories (slug, name, summary, sort) VALUES (${slug}, ${name}, ${summary}, ${i})
        ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug RETURNING id`;
      catId[i + 1] = row.id;
    }

    const prods: [string, string, number, string, string][] = [
      ['hydrochloric-acid-ar', 'Hydrochloric acid (AR)', 1, 'Analytical reagent grade for titration and lab use.', '500 ml, 2.5 L'],
      ['sodium-hydroxide-pellets', 'Sodium hydroxide pellets', 1, 'Lab grade pellets for teaching and testing labs.', '500 g, 5 kg'],
      ['phenolphthalein-indicator', 'Phenolphthalein indicator', 1, 'Ready-to-use indicator solution for school and college labs.', '100 ml, 500 ml'],
      ['sodium-hypochlorite', 'Sodium hypochlorite', 2, 'Disinfection for drinking water, ETP and STP outlets.', '35 L can, 200 L drum, 1,000 L IBC'],
      ['poly-aluminium-chloride', 'Poly aluminium chloride (PAC)', 2, 'Coagulant for clarifying raw water and effluent.', '25 kg bag, 50 kg bag'],
      ['ferric-chloride', 'Ferric chloride', 2, 'Coagulant for effluent treatment and phosphate removal.', '35 L can, 200 L drum'],
      ['labsa-acid-slurry', 'LABSA (acid slurry)', 3, 'Main active for detergent powders and liquid detergents.', '50 kg drum, 200 L drum'],
      ['sles', 'SLES', 3, 'Foaming surfactant for liquid detergents and shampoos.', '50 kg can, 200 L drum'],
      ['glass-cleaner-concentrate', 'Glass cleaner concentrate', 3, 'Dilute-to-use concentrate for cleaning product brands.', '5 L, 50 L can'],
    ];
    for (const [i, [slug, name, cat, summary, packs]] of prods.entries()) {
      await tx`INSERT INTO products (slug, name, category_id, summary, description, pack_sizes, sort, published)
        VALUES (${slug}, ${name}, ${catId[cat]}, ${summary}, ${summary}, ${packs}, ${i}, TRUE) ON CONFLICT (slug) DO NOTHING`;
    }

    const inds: [string, string, string][] = [
      ['schools-colleges-labs', 'Schools, colleges and labs', 'Teaching and testing chemicals in small, safe packs.'],
      ['water-wastewater-treatment', 'Water and wastewater treatment', 'Reliable chemicals for ETP, STP and water plant operators.'],
      ['detergent-cleaning-manufacturers', 'Detergent and cleaning manufacturers', 'Raw materials for detergent, soap and cleaning product makers.'],
      ['hospitals-pharma', 'Hospitals and pharma', 'Lab reagents and cleaning chemicals for clinical settings.'],
    ];
    for (const [i, [slug, name, summary]] of inds.entries()) {
      await tx`INSERT INTO industries (slug, name, summary, description, sort) VALUES (${slug}, ${name}, ${summary}, ${summary}, ${i}) ON CONFLICT (slug) DO NOTHING`;
    }
  });
}

/** Await before any query. Creates tables and seeds once per process. */
export function ready(): Promise<void> {
  if (!g.__alzaReady) g.__alzaReady = init().catch((e) => { g.__alzaReady = undefined; throw e; });
  return g.__alzaReady;
}

export { schema };
