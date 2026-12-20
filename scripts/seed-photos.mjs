#!/usr/bin/env node
/**
 * Seeds the placeholder stock photos (see STOCK_PHOTOS.md) into a database:
 * hero slides, the About image, and images for ranges, industries and products.
 *
 *   npm run seed:photos            fill only what has no image yet (safe to re-run)
 *   npm run seed:photos -- --force replace existing images too
 *   npm run seed:photos -- --dry   show what would change, download nothing
 *
 * Each photo is downloaded from Unsplash (free Unsplash License) and uploaded to this site's own
 * storage, exactly like an admin upload: Cloudinary when CLOUDINARY_URL is set, else ./data/files.
 * That keeps every URL passing the site's "own upload" checks. Run the site once first so the
 * tables and starter content exist.
 */
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';

const FORCE = process.argv.includes('--force');
const DRY = process.argv.includes('--dry');

const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL is not set.'); process.exit(1); }
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
const sql = postgres(url, { ssl: isLocal ? false : 'require', prepare: false, max: 1, onnotice: () => {} });

const unsplash = (photo, w) => `https://images.unsplash.com/${photo}?w=${w}&q=78&fm=jpg&fit=crop&crop=entropy`;

const HERO = [
  { photo: 'photo-1786532852011-443cba5dc9fe', heading: 'Chemicals for labs, water treatment and cleaning, made in Gujarat.', text: 'Factory-direct supply with consistent batches, delivered across India.' },
  { photo: 'photo-1617155093730-a8bf47be792d', heading: 'Lab reagents for schools, colleges and testing labs.', text: 'Analytical and lab grade chemicals in safe, small packs.' },
  { photo: 'photo-1774789599304-cca1e1ffbb95', heading: 'Water treatment chemicals for ETP, STP and drinking water.', text: 'PAC, ferric chloride and sodium hypochlorite in cans, drums and IBCs.' },
  { photo: 'photo-1790655570706-fd0b13a315f1', heading: 'Detergent raw materials, by the drum.', text: 'LABSA, SLES and concentrates for detergent and cleaning product makers.' },
];
const ABOUT = 'photo-1613620855495-129bee8746b7';
/** [table, name contains (case-insensitive), Unsplash photo] */
const ROWS = [
  ['categories', 'laboratory', 'photo-1602052577122-f73b9710adba'],
  ['categories', 'water', 'photo-1787632352499-903d7d5909af'],
  ['categories', 'detergent', 'photo-1642429948123-bb852afcb0f1'],
  ['industries', 'school', 'photo-1758685848587-7bc7487b6e85'],
  ['industries', 'water', 'photo-1622322977879-af6982dcba00'],
  ['industries', 'detergent', 'photo-1546552768-9e3a94b38a59'],
  ['industries', 'hospital', 'photo-1579154204601-01588f351e67'],
  ['products', 'hydrochloric', 'photo-1742137587512-1276fbcf973c'],
  ['products', 'sodium hydroxide', 'photo-1573883430438-e08d0b542c5c'],
  ['products', 'phenolphthalein', 'photo-1554475901-e2ce1a3f857e'],
  ['products', 'hypochlorite', 'photo-1527066236128-2ff79f7b9705'],
  ['products', 'poly aluminium', 'photo-1669139470813-827cbcf54b20'],
  ['products', 'ferric', 'photo-1595500381966-eee2034aae48'],
  ['products', 'labsa', 'photo-1777304610456-e9d6206b19a2'],
  ['products', 'sles', 'photo-1643482081334-0b860cca9167'],
  ['products', 'glass cleaner', 'photo-1628177142898-93e36e4e3a50'],
];

let cloudinary = null;
if (process.env.CLOUDINARY_URL) cloudinary = (await import('cloudinary')).v2;
const FILE_DIR = path.join(process.cwd(), 'data', 'files');

/** Downloads a photo and stores it like an admin upload. Returns the public URL. */
async function store(photo, w) {
  if (DRY) return `(would upload ${photo})`;
  const r = await fetch(unsplash(photo, w), { signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`Download failed for ${photo}: HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error(`Not a JPEG: ${photo}`);
  const id = randomBytes(8).toString('hex');
  if (cloudinary) {
    const res = await new Promise((ok, no) =>
      cloudinary.uploader.upload_stream({ folder: 'alza-chemicals', public_id: id, resource_type: 'image', overwrite: false }, (e, x) => (e ? no(e) : ok(x))).end(buf));
    return res.secure_url.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
  }
  await fs.mkdir(FILE_DIR, { recursive: true });
  await fs.writeFile(path.join(FILE_DIR, `${id}.jpg`), buf);
  return `/api/files/${id}.jpg`;
}

try {
  const [row] = await sql`SELECT value FROM settings WHERE key = 'site'`;
  if (!row) throw new Error('No site settings yet. Start the site once (npm run dev) so it creates the tables and starter content.');
  const s = JSON.parse(row.value);
  let changed = 0;

  if (FORCE || !s.heroSlides?.length) {
    s.heroSlides = [];
    for (const h of HERO) s.heroSlides.push({ image: await store(h.photo, 1920), heading: h.heading, text: h.text });
    console.log(`hero: ${HERO.length} slides`); changed++;
  } else console.log('hero: has slides, kept');

  if (FORCE || !s.about?.image) { s.about.image = await store(ABOUT, 1200); console.log('about: image set'); changed++; }
  else console.log('about: has an image, kept');

  if (!DRY) await sql`UPDATE settings SET value = ${JSON.stringify(s)} WHERE key = 'site'`;

  for (const [table, match, photo] of ROWS) {
    const rows = await sql`SELECT id, name, image FROM ${sql(table)} WHERE lower(name) LIKE ${`%${match}%`}`;
    if (rows.length !== 1) { console.log(`${table} "${match}": ${rows.length} matches, skipped`); continue; }
    const [r] = rows;
    if (r.image && !FORCE) { console.log(`${table} ${r.name}: has an image, kept`); continue; }
    const img = await store(photo, 1200);
    if (!DRY) await sql`UPDATE ${sql(table)} SET image = ${img} WHERE id = ${r.id}`;
    console.log(`${table} ${r.name}: image set`); changed++;
  }
  console.log(DRY ? `Dry run: ${changed} would change.` : `Done: ${changed} updated.`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await sql.end();
}
