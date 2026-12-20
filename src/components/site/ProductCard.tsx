import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Thumb } from './Thumb';
import { cardHover, focusRing } from './styles';

export function packList(packSizes: string) {
  return packSizes.split(/,(?!\d{3}\b)/).map((s) => s.trim()).filter(Boolean);
}

type P = { slug: string; name: string; summary: string; image: string; packSizes: string };

export function ProductCard({ product, categoryName }: { product: P; categoryName?: string }) {
  const packs = packList(product.packSizes);
  return (
    <article className="h-full">
      <Link href={`/products/${product.slug}`} className={cn('group block h-full rounded-xl', focusRing)}>
        <Card className={cn('h-full gap-0 overflow-hidden py-0 shadow-none', cardHover)}>
          <Thumb src={product.image} alt={product.name} label={product.name} className="border-b" />
          <div className="flex flex-1 flex-col px-[18px] pt-4 pb-[18px]">
            {categoryName && <p className="mb-1.5 text-xs font-bold tracking-[0.06em] text-primary uppercase">{categoryName}</p>}
            <h3 className="mb-1.5 text-[1.0625rem] leading-[1.2] font-bold tracking-[-0.015em]">{product.name}</h3>
            {product.summary && <p className="mb-3 line-clamp-3 text-[0.9rem] leading-relaxed text-muted-foreground">{product.summary}</p>}
            {packs.length > 0 && (
              <p className="mb-3.5 flex flex-wrap gap-1.5">
                <span className="sr-only">Pack sizes: </span>
                {packs.slice(0, 3).map((k) => (
                  <Badge key={k} variant="secondary" className="rounded-md px-2 py-0.5 text-[0.8125rem] font-normal text-foreground">{k}</Badge>
                ))}
                {packs.length > 3 && (
                  <Badge variant="outline" className="rounded-md px-2 py-0.5 text-[0.8125rem] font-normal text-muted-foreground">
                    +{packs.length - 3}<span className="sr-only"> more</span>
                  </Badge>
                )}
              </p>
            )}
            <span className="mt-auto text-[0.9rem] font-bold text-primary" aria-hidden="true">View details &rarr;</span>
          </div>
        </Card>
      </Link>
    </article>
  );
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-5 min-[560px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">{children}</div>;
}
