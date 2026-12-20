import { MIME, readFile } from '@/lib/storage';

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const buf = await readFile(name);
  if (!buf) return new Response('Not found', { status: 404 });
  const ext = name.split('.').pop()!;
  return new Response(new Uint8Array(buf), {
    headers: {
      'Content-Type': MIME[ext],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
      ...(ext === 'pdf' ? { 'Content-Disposition': 'inline; filename="alza-chemicals-brochure.pdf"' } : {}),
    },
  });
}
