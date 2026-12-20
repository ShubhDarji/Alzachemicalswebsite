import 'server-only';

/** Verifies a Turnstile token with Cloudflare. Off (always passes) when TURNSTILE_SECRET_KEY is unset. */
export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token || token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'unknown') body.set('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(8000) });
    const d = (await r.json()) as { success?: boolean; action?: string };
    return d.success === true && (!d.action || d.action === 'lead');
  } catch (e) {
    console.error('[turnstile] verify failed:', e instanceof Error ? e.message : e);
    return false;
  }
}
