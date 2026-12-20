const dev = process.env.NODE_ENV !== 'production';

/**
 * Content Security Policy: only this site, Cloudinary images and Cloudflare Turnstile may load.
 * 'unsafe-inline' scripts are needed by Next's inline bootstrap without a per-request nonce;
 * outside scripts are still blocked. Dev adds eval and websockets for hot reload.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ''}`,
  // cdn.puck.run: the page editor's own font.
  "style-src 'self' 'unsafe-inline' https://cdn.puck.run",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self' data: https://cdn.puck.run",
  `connect-src 'self' https://challenges.cloudflare.com${dev ? ' ws: wss:' : ''}`,
  "frame-src 'self' https://challenges.cloudflare.com",
  "media-src 'self' https://res.cloudinary.com",
  "worker-src 'self' blob:",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(dev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Content-Security-Policy', value: csp },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['postgres', 'cloudinary'],
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
