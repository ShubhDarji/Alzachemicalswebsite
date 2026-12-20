import { getCategories, getSettings } from '@/lib/data';
import { Header } from './Header';
import { Footer } from './Footer';

// Public-site chrome. Used by each public page (not the root layout) so /admin stays free of it.
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  return (
    // One wrapper element on purpose: on navigation Next scrolls the page's top-level nodes into view.
    // With several siblings (footer included) and an off-screen skip link first, it ended at the footer.
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="absolute -top-12 left-3 z-[100] rounded-md bg-primary px-4 py-2.5 font-bold text-white no-underline focus:top-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        Skip to content
      </a>
      <Header brandName={settings.brandName} phone={settings.phone} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <Footer settings={settings} categories={categories} />
    </div>
  );
}
