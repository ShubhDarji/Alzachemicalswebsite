import Link from 'next/link';
import { SiteShell } from '@/components/site/SiteShell';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { container, eyebrow, h1 } from '@/components/site/styles';

export default function NotFound() {
  return (
    <SiteShell>
      <section className={cn(container, 'flex min-h-[50vh] flex-col items-center justify-center py-14 text-center md:py-[88px]')}>
        <p className={eyebrow}>Error 404</p>
        <h1 className={h1}>We could not find that page</h1>
        <p className="mb-6 text-muted-foreground">The page may have moved or the product may no longer be listed.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="h-11 px-5 font-bold"><Link href="/products">Browse products</Link></Button>
          <Button asChild variant="outline" size="lg" className="h-11 border-[1.5px] border-primary px-5 font-bold text-primary hover:bg-secondary hover:text-brand-dark"><Link href="/">Go to home</Link></Button>
        </div>
      </section>
    </SiteShell>
  );
}
