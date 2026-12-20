import { getUser } from '@/lib/auth';
import { saveFile, sniff } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const MB = 1024 * 1024;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  if (user.role !== 'admin') return json({ error: 'Only admins can upload files.' }, 403);

  const len = Number(req.headers.get('content-length') ?? 0);
  if (len > 21 * MB) return json({ error: 'File is too large. Images up to 5 MB, PDFs up to 20 MB.' }, 413);

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get('file');
  } catch {
    return json({ error: 'Could not read the upload.' }, 400);
  }
  if (!file || typeof file === 'string') return json({ error: 'No file was sent.' }, 400);
  if (file.size === 0) return json({ error: 'The file is empty.' }, 400);
  if (file.size > 20 * MB) return json({ error: 'File is too large. Images up to 5 MB, PDFs up to 20 MB.' }, 413);

  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) return json({ error: 'Unsupported file type. Use PNG, JPG, WebP, GIF or PDF.' }, 415);
  if (ext !== 'pdf' && buf.length > 5 * MB) return json({ error: 'Images must be 5 MB or smaller.' }, 413);

  try {
    return json({ url: await saveFile(buf, ext) });
  } catch (e) {
    console.error('Upload failed', e);
    return json({ error: 'Upload failed. Please try again.' }, 502);
  }
}
