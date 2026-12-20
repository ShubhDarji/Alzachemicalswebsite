import 'server-only';
import { headers } from 'next/headers';

/**
 * The visitor's IP, read only from a header the host sets (a visitor cannot fake it).
 * Vercel sets x-real-ip. Behind Cloudflare set TRUSTED_IP_HEADER=cf-connecting-ip.
 * Fallback: the right-most x-forwarded-for entry, which is the one added by our own proxy.
 */
export function ipFrom(h: Headers): string {
  const trusted = h.get(process.env.TRUSTED_IP_HEADER || 'x-real-ip')?.trim();
  if (trusted) return trusted;
  const fwd = h.get('x-forwarded-for')?.split(',').map((x) => x.trim()).filter(Boolean);
  return fwd?.at(-1) || 'unknown';
}

export async function clientIp(): Promise<string> {
  return ipFrom(await headers());
}
