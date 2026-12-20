import 'server-only';
// Uploads: Cloudinary when CLOUDINARY_URL is set (production), else ./data/files on local disk (development only).
import { promises as fs } from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { v2 as cloudinary } from 'cloudinary';

export const FILE_DIR = path.join(process.cwd(), 'data', 'files');
export const FILE_NAME_RE = /^[a-f0-9]{16}\.(png|jpg|webp|gif|pdf)$/;
export const MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf',
};

const FOLDER = 'alza-chemicals';
// CLOUDINARY_URL looks like cloudinary://<key>:<secret>@<cloud_name>; the SDK reads it from the environment.
const cloudName = () => /@([a-z0-9_-]+)\s*$/i.exec(process.env.CLOUDINARY_URL ?? '')?.[1] ?? '';
export const usesCloudinary = () => cloudName() !== '';

/** Detects type from magic bytes; never trust the client's name or MIME. */
export function sniff(b: Buffer): keyof typeof MIME | null {
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (b.length > 6 && /^GIF8[79]a$/.test(b.toString('ascii', 0, 6))) return 'gif';
  if (b.length > 5 && b.toString('ascii', 0, 5) === '%PDF-') return 'pdf';
  return null;
}

/** True only for files this site uploaded: our Cloudinary folder, or our local /api/files route. */
export function isOwnFileUrl(u: string): boolean {
  if (/^\/api\/files\/[a-f0-9]{16}\.(png|jpg|webp|gif|pdf)$/.test(u)) return true;
  const cn = cloudName();
  if (!cn) return false;
  const re = new RegExp(`^https://res\\.cloudinary\\.com/${cn}/(image|raw)/upload/(f_auto,q_auto/)?(v\\d+/)?${FOLDER}/[a-z0-9]{16}(\\.pdf)?(\\.(png|jpg|webp|gif))?$`);
  return re.test(u);
}

/** Saves bytes; returns the public URL (Cloudinary https URL, or "/api/files/<name>" locally). */
export async function saveFile(buf: Buffer, ext: string): Promise<string> {
  const id = randomBytes(8).toString('hex');
  if (usesCloudinary()) {
    const isPdf = ext === 'pdf';
    // PDFs go up as "raw" files: Cloudinary blocks PDF delivery on the image pipeline by default.
    const res = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: FOLDER, public_id: isPdf ? `${id}.pdf` : id, resource_type: isPdf ? 'raw' : 'image', overwrite: false },
        (err, r) => (err || !r ? reject(err ?? new Error('Upload failed')) : resolve(r)),
      ).end(buf);
    });
    // Images: serve WebP/AVIF at an automatic quality to keep pages fast.
    return isPdf ? res.secure_url : res.secure_url.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
  }
  if (process.env.NODE_ENV === 'production') throw new Error('CLOUDINARY_URL is not set. Uploads need Cloudinary in production.');
  await fs.mkdir(FILE_DIR, { recursive: true });
  const name = `${id}.${ext}`;
  await fs.writeFile(path.join(FILE_DIR, name), buf);
  return `/api/files/${name}`;
}

export async function readFile(name: string): Promise<Buffer | null> {
  if (!FILE_NAME_RE.test(name)) return null;
  try { return await fs.readFile(path.join(FILE_DIR, name)); } catch { return null; }
}
