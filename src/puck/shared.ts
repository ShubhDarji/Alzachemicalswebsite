/**
 * Company info that is shared by every page (Admin > Site content), made editable inside the page editor.
 * - Editor: company blocks and the page's "Company details" panel are filled from Site content.
 * - Publish: the values are written back to Site content, so every page shows them.
 * - Public pages always render company blocks from Site content (never from a page's own copy).
 */
import type { Data } from '@puckeditor/core';
import type { SiteSettings } from '@/lib/site-settings';

type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const arr = (v: unknown) => (Array.isArray(v) ? (v as Obj[]) : []);

export const COMPANY_FIELDS = ['brandName', 'tagline', 'phone', 'whatsapp', 'email', 'address'] as const;

/** Props a company block gets from Site content. */
export function sharedProps(type: string, s: SiteSettings): Obj | null {
  switch (type) {
    case 'SiteHero': return { eyebrow: s.hero.eyebrow, heading: s.hero.heading, sub: s.hero.sub, cta: s.hero.cta, slides: s.heroSlides.map((x) => ({ ...x })) };
    case 'Stats': return { items: s.stats.map((x) => ({ ...x })) };
    case 'About': return { heading: s.about.heading, body: s.about.body, image: s.about.image };
    case 'WhyUs': return { items: s.whyUs.map((x) => ({ ...x })) };
    case 'ServiceAreas': return { areas: s.serviceAreas.join(', ') };
    default: return null;
  }
}

function mapBlocks(content: unknown, fn: (b: Obj) => Obj): unknown {
  if (!Array.isArray(content)) return content;
  return content.map((raw) => {
    if (!raw || typeof raw !== 'object') return raw;
    const b = fn(raw as Obj);
    const props = { ...(b.props as Obj) };
    for (const [k, v] of Object.entries(props)) if (Array.isArray(v) && v.some((x) => x && typeof x === 'object' && 'type' in x && 'props' in x)) props[k] = mapBlocks(v, fn);
    return { ...b, props };
  });
}

/**
 * Editor load: fill company blocks and the root company panel from current Site content.
 * onlyMissing keeps values already in the page (an unpublished draft) and fills only what is absent,
 * so publishing can never blank out company info.
 */
export function withShared(data: Data, s: SiteSettings, onlyMissing = false): Data {
  const merge = (cur: Obj, add: Obj) => {
    if (!onlyMissing) return { ...cur, ...add };
    const out = { ...cur };
    for (const [k, v] of Object.entries(add)) if (out[k] === undefined) out[k] = v;
    return out;
  };
  const content = mapBlocks(data.content, (b) => {
    const sp = sharedProps(String(b.type), s);
    return sp ? { ...b, props: merge(b.props as Obj, sp) } : b;
  }) as Data['content'];
  const rootProps = { ...((data.root as { props?: Obj })?.props ?? {}) } as Obj;
  for (const k of COMPANY_FIELDS) if (!onlyMissing || rootProps[k] === undefined) rootProps[k] = s[k];
  return { ...data, root: { ...data.root, props: rootProps }, content };
}

/** Publish: build new Site content from the page. The first block of each type wins. */
export function settingsFromPage(data: Data, s: SiteSettings): SiteSettings {
  const next: SiteSettings = structuredClone(s);
  const root = ((data.root as { props?: Obj })?.props ?? {}) as Obj;
  for (const k of COMPANY_FIELDS) if (typeof root[k] === 'string') next[k] = root[k] as string;
  if (typeof root.whatsapp === 'string') next.whatsapp = (root.whatsapp as string).replace(/\D/g, '');
  const seen = new Set<string>();
  mapBlocks(data.content, (b) => {
    const type = String(b.type);
    const p = (b.props ?? {}) as Obj;
    if (seen.has(type)) return b;
    switch (type) {
      case 'SiteHero':
        if (p.heading === undefined) return b;
        next.hero = { ...next.hero, eyebrow: str(p.eyebrow), heading: str(p.heading), sub: str(p.sub), cta: str(p.cta) };
        if (p.slides !== undefined) next.heroSlides = arr(p.slides).map((x) => ({ image: str(x.image), heading: str(x.heading), text: str(x.text) })).filter((x) => x.image || x.heading || x.text);
        break;
      case 'Stats': if (p.items === undefined) return b; next.stats = arr(p.items).map((x) => ({ value: str(x.value), label: str(x.label) })).filter((x) => x.value || x.label); break;
      case 'About': if (p.heading === undefined) return b; next.about = { heading: str(p.heading), body: str(p.body), image: str(p.image) }; break;
      case 'WhyUs': if (p.items === undefined) return b; next.whyUs = arr(p.items).map((x) => ({ title: str(x.title), text: str(x.text) })).filter((x) => x.title || x.text); break;
      case 'ServiceAreas':
        if (p.areas === undefined) return b;
        next.serviceAreas = str(p.areas).split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
        break;
      default: return b;
    }
    seen.add(type);
    return b;
  });
  return next;
}
