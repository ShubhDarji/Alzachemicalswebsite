'use client';
import { useEffect, useRef } from 'react';

/**
 * Cloudflare Turnstile bot check. Most visitors never see it ("interaction-only"); it shows a
 * checkbox only when Cloudflare is unsure. Renders nothing when NEXT_PUBLIC_TURNSTILE_SITE_KEY is unset.
 */
type TurnstileApi = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: TurnstileApi } }

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const turnstileOn = !!SITE_KEY;

let loading: Promise<void> | null = null;
function load() {
  if (window.turnstile) return Promise.resolve();
  loading ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = SRC; s.async = true; s.onload = () => res(); s.onerror = () => { loading = null; rej(new Error('Turnstile failed to load')); };
    document.head.appendChild(s);
  });
  return loading;
}

/** `onToken('')` means the token expired or errored; `resetKey` changing asks for a fresh token. */
export function Turnstile({ onToken, resetKey }: { onToken: (t: string) => void; resetKey: number }) {
  const el = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const cb = useRef(onToken);
  useEffect(() => { cb.current = onToken; });

  useEffect(() => {
    if (!SITE_KEY) return;
    let gone = false;
    load().then(() => {
      if (gone || !el.current || !window.turnstile) return;
      id.current = window.turnstile.render(el.current, {
        sitekey: SITE_KEY, appearance: 'interaction-only', action: 'lead',
        callback: (t: string) => cb.current(t),
        'expired-callback': () => cb.current(''),
        'error-callback': () => cb.current(''),
      });
    }).catch(() => cb.current(''));
    return () => { gone = true; if (id.current) window.turnstile?.remove(id.current); id.current = null; };
  }, []);

  useEffect(() => {
    if (resetKey && id.current) { cb.current(''); window.turnstile?.reset(id.current); }
  }, [resetKey]);

  if (!SITE_KEY) return null;
  return <div ref={el} className="mt-4 flex justify-center empty:hidden" />;
}
