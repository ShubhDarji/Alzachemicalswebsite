import 'server-only';
import nodemailer from 'nodemailer';
import type { SiteSettings } from '@/lib/site-settings';
import { isOwnFileUrl, readFile } from '@/lib/storage';
import { EMAIL_LOGO_CID, EMAIL_LOGO_PNG } from '@/lib/email-logo';

const logoAttachment = { filename: 'alza-logo.png', content: EMAIL_LOGO_PNG, contentType: 'image/png', cid: EMAIL_LOGO_CID };

const MAX_ATTACH = 10 * 1024 * 1024; // bigger brochures go as a link only, to keep the email deliverable

/** The uploaded brochure PDF as bytes, or null (not uploaded, not ours, not a PDF, too big, or unreachable). */
async function brochurePdf(url: string): Promise<Buffer | null> {
  if (!url || !isOwnFileUrl(url) || !/\.pdf$/i.test(url)) return null;
  try {
    let buf: Buffer | null;
    if (url.startsWith('/api/files/')) buf = await readFile(url.slice('/api/files/'.length));
    else {
      const r = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!r.ok || Number(r.headers.get('content-length') || 0) > MAX_ATTACH) return null;
      buf = Buffer.from(await r.arrayBuffer());
    }
    if (!buf || buf.length > MAX_ATTACH || buf.subarray(0, 4).toString() !== '%PDF') return null;
    return buf;
  } catch (e) {
    console.error('[lead] brochure fetch failed:', e instanceof Error ? e.message : e);
    return null;
  }
}

/** Absolute link to the brochure (local uploads are served from this site). */
function brochureLink(url: string) {
  return url.startsWith('/') ? `${(process.env.SITE_URL || '').replace(/\/$/, '')}${url}` : url;
}

export type LeadAlertData = {
  name: string;
  phone: string;
  email: string;
  company: string;
  city: string;
  interest: string;
  message: string;
  source: string;
  createdAt: string;
};

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function transport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(SMTP_PORT) || 587;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS || '' } : undefined,
  });
}

function siteUrl() {
  return (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
}

export async function sendLeadAlert(lead: LeadAlertData, settings: SiteSettings): Promise<void> {
  const to = settings.leadAlertEmails
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const { SMTP_HOST, SMTP_FROM } = process.env;
  const summary = `[lead] ${lead.name} | ${lead.phone} | ${lead.email} | ${lead.company}, ${lead.city} | interest: ${lead.interest || '-'} | source: ${lead.source || '-'}`;

  if (!SMTP_HOST || !SMTP_FROM || to.length === 0) {
    console.info(`${summary} (email alert not sent: SMTP or recipients not configured)`);
    return;
  }

  const digits = lead.phone.replace(/\D/g, '');
  // Indian 10-digit numbers get the 91 country code for wa.me.
  const waDigits = digits.length === 10 ? `91${digits}` : digits;
  const telHref = `tel:${lead.phone.replace(/[^\d+]/g, '')}`;
  const waHref = `https://wa.me/${waDigits}`;
  const adminHref = `${siteUrl()}/admin/leads`;

  const rows: [string, string][] = [
    ['Name', lead.name],
    ['Phone', lead.phone],
    ['Email', lead.email],
    ['Company', lead.company],
    ['City', lead.city],
    ['Interest', lead.interest || '-'],
    ['Message', lead.message || '-'],
    ['Source', lead.source || '-'],
    ['Received', lead.createdAt],
    ['Brochure', settings.brochureUrl ? 'Emailed to the customer' : 'Not sent: no brochure uploaded yet (Admin > Site content)'],
  ];

  const text = [
    'New lead from the website',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `Call: ${telHref}`,
    `WhatsApp: ${waHref}`,
    `Open leads: ${adminHref}`,
  ].join('\n');

  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1a2b33">
<img src="cid:${EMAIL_LOGO_CID}" width="100" height="60" alt="Alza Chemicals" style="display:block;border:0;margin:0 0 12px">
<h2 style="margin:0 0 12px">New lead from the website</h2>
<table cellpadding="6" style="border-collapse:collapse">
${rows
  .map(
    ([k, v]) =>
      `<tr><td style="color:#5b6b73;vertical-align:top"><strong>${esc(k)}</strong></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`,
  )
  .join('\n')}
</table>
<p style="margin-top:16px"><a href="${esc(telHref)}">Call ${esc(lead.phone)}</a> &nbsp;|&nbsp; <a href="${esc(waHref)}">WhatsApp</a> &nbsp;|&nbsp; <a href="${esc(adminHref)}">Open leads in admin</a></p>
</div>`;

  await transport().sendMail({
    from: SMTP_FROM,
    to: to.join(', '),
    replyTo: lead.email,
    subject: `New lead: ${lead.name}, ${lead.company} (${lead.city})`.replace(/[\r\n]+/g, ' '),
    text,
    html,
    attachments: [logoAttachment],
  });
}

/**
 * Thank-you email to the person who filled in the form, with the brochure link when one is uploaded.
 * It never repeats their free-text message, so the form cannot be used to send arbitrary text to others;
 * rate limits and the bot check limit how often it can be triggered.
 */
export async function sendLeadConfirmation(lead: LeadAlertData, settings: SiteSettings): Promise<void> {
  const { SMTP_HOST, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_FROM || !lead.email) return;

  const brand = settings.brandName || 'Alza Chemicals';
  const first = lead.name.split(/\s+/)[0] || lead.name;
  const brochure = settings.brochureUrl ? brochureLink(settings.brochureUrl) : '';
  const pdf = await brochurePdf(settings.brochureUrl || '');
  const wa = settings.whatsapp.replace(/\D/g, '');
  const waHref = wa ? `https://wa.me/${wa}` : '';
  const telHref = settings.phone ? `tel:${settings.phone.replace(/[^\d+]/g, '')}` : '';
  const replyTo = settings.email || settings.leadAlertEmails.split(',')[0]?.trim() || undefined;
  const site = siteUrl();

  const text = [
    `Hello ${first},`,
    '',
    `Thank you for contacting ${brand}. We have received your enquiry${lead.interest ? ` about ${lead.interest}` : ''}, and our sales team will call or WhatsApp you shortly with prices.`,
    '',
    pdf ? 'Our product brochure is attached to this email.' : brochure ? `Download our product brochure: ${brochure}` : 'We will send you our product brochure shortly.',
    '',
    'Need us sooner?',
    settings.phone ? `Call: ${settings.phone}` : '',
    waHref ? `WhatsApp: ${waHref}` : '',
    settings.email ? `Email: ${settings.email}` : '',
    '',
    'Regards,',
    `Sales team, ${brand}`,
    settings.address || '',
    site,
    '',
    `You are getting this email because this address was entered in the enquiry form on our website. If that was not you, please ignore it.`,
  ].filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n');

  const btn = 'display:inline-block;padding:12px 22px;border-radius:8px;font-weight:bold;text-decoration:none';
  const html = `<div style="background:#f6f7f9;padding:24px 12px;font-family:Arial,sans-serif;color:#1a2b33">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
<div style="padding:20px 24px;border-bottom:4px solid #2b2d7c;text-align:center"><img src="cid:${EMAIL_LOGO_CID}" width="150" height="90" alt="${esc(brand)}" style="display:inline-block;border:0"></div>
<div style="padding:24px;font-size:15px;line-height:1.6">
<p style="margin:0 0 12px">Hello ${esc(first)},</p>
<p style="margin:0 0 12px">Thank you for contacting ${esc(brand)}. We have received your enquiry${lead.interest ? ` about <strong>${esc(lead.interest)}</strong>` : ''}, and our sales team will call or WhatsApp you shortly with prices.</p>
${brochure
  ? `${pdf ? '<p style="margin:0 0 12px">Our product brochure is attached to this email (PDF).</p>' : ''}<p style="margin:20px 0"><a href="${esc(brochure)}" style="${btn};background:#d62828;color:#ffffff">${pdf ? 'Or open the brochure online' : 'Download the brochure'}</a></p>`
  : '<p style="margin:0 0 12px">We will send you our product brochure shortly.</p>'}
<p style="margin:20px 0 8px;font-weight:bold">Need us sooner?</p>
<p style="margin:0">
${telHref ? `<a href="${esc(telHref)}" style="${btn};background:#2b2d7c;color:#ffffff;margin:0 8px 8px 0">Call ${esc(settings.phone)}</a>` : ''}
${waHref ? `<a href="${esc(waHref)}" style="${btn};background:#25d366;color:#ffffff;margin:0 8px 8px 0">WhatsApp us</a>` : ''}
</p>
<p style="margin:20px 0 0">Regards,<br>Sales team, ${esc(brand)}</p>
</div>
<div style="padding:16px 24px;background:#f6f7f9;font-size:12px;color:#5b6b73;line-height:1.5">
${settings.address ? `${esc(settings.address)}<br>` : ''}${site ? `<a href="${esc(site)}" style="color:#5b6b73">${esc(site.replace(/^https?:\/\//, ''))}</a><br>` : ''}
You are getting this email because this address was entered in the enquiry form on our website. If that was not you, please ignore it.
</div>
</div>
</div>`;

  await transport().sendMail({
    from: SMTP_FROM,
    to: lead.email,
    replyTo,
    subject: `${pdf ? 'Your brochure' : 'Thank you for your enquiry'} - ${brand}`.replace(/[\r\n]+/g, ' '),
    text,
    html,
    attachments: [logoAttachment, ...(pdf ? [{ filename: `${brand.replace(/[^\w .-]/g, '')} brochure.pdf`, content: pdf, contentType: 'application/pdf' }] : [])],
  });
}
