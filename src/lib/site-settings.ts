// Editable site-wide content, stored as one JSON row in `settings` (key "site").
export type SiteSettings = {
  brandName: string;
  tagline: string;
  phone: string; // shown + click-to-call, e.g. "+91 98765 43210"
  whatsapp: string; // digits with country code, e.g. "919876543210"
  email: string;
  address: string;
  mapUrl: string;
  hero: { eyebrow: string; heading: string; sub: string; cta: string; image: string };
  // Full-width hero carousel. Empty heading/text fall back to hero.heading / hero.sub. No slides = static hero.
  heroSlides: { image: string; heading: string; text: string }[];
  about: { heading: string; body: string; image: string };
  stats: { value: string; label: string }[];
  whyUs: { title: string; text: string }[];
  serviceAreas: string[]; // Gujarat cities shown for local search
  brochureUrl: string; // uploaded PDF URL (Cloudinary, or /api/files/<name>.pdf locally)
  leadAlertEmails: string; // comma separated
  footerNote: string;
};

export const defaultSettings: SiteSettings = {
  brandName: 'Alza Chemicals',
  tagline: 'Chemical manufacturer for labs, water treatment and cleaning',
  phone: '+91 00000 00000',
  whatsapp: '910000000000',
  email: 'sales@example.com',
  address: 'Gujarat, India',
  mapUrl: '',
  hero: {
    eyebrow: 'Manufacturer - Gujarat, India',
    heading: 'Chemicals for labs, water treatment and cleaning, made in Gujarat.',
    sub: 'Laboratory and teaching reagents, water treatment chemicals and detergent raw materials. Factory-direct, consistent batches, supplied across India.',
    cta: 'Download the brochure',
    image: '',
  },
  heroSlides: [],
  about: {
    heading: 'About Alza Chemicals',
    body: 'Alza Chemicals manufactures laboratory, water treatment and cleaning chemicals for businesses, institutions and plants across Gujarat and India.',
    image: '',
  },
  stats: [
    { value: '3', label: 'Product ranges' },
    { value: 'Gujarat', label: 'Manufacturing base' },
    { value: 'Pan-India', label: 'Customers served' },
  ],
  whyUs: [
    { title: 'Manufacturer, not a trader', text: 'Factory-direct pricing and full control over quality.' },
    { title: 'Consistent batches', text: 'Every batch made to the same specification.' },
    { title: 'Lab packs to drums', text: 'From 100 g bottles to 1,000 L IBC tanks.' },
  ],
  serviceAreas: ['Ahmedabad', 'Vadodara', 'Surat', 'Rajkot', 'Ankleshwar', 'Vapi', 'Bharuch', 'Gandhinagar'],
  brochureUrl: '',
  leadAlertEmails: '',
  footerNote: '© 2026 Alza Chemicals. All rights reserved.',
};
