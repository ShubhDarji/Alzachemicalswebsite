/** Free canvas items, shared by the public page (server) and the editor. */
import Link from 'next/link';
import { LeadButton } from '@/components/LeadProvider';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { hex } from './color';

export type CanvasItem = {
  kind: 'heading' | 'text' | 'button' | 'image';
  text: string; image: string; href: string; action: string;
  x: number; y: number; w: number;
  size: string; align: string; color: string; bold: boolean;
};

export const CANVAS_HEIGHTS = { sm: 'Short', md: 'Medium', lg: 'Tall', xl: 'Extra tall' } as const;
export const canvasHeight = (h: string) => ({ sm: 320, md: 480, lg: 640, xl: 800 } as Record<string, number>)[h] ?? 480;

const HEADING = { sm: 'text-xl md:text-2xl', md: 'text-2xl md:text-4xl', lg: 'text-3xl md:text-5xl', xl: 'text-4xl md:text-7xl' } as Record<string, string>;
const TEXT = { sm: 'text-sm', md: 'text-base', lg: 'text-lg md:text-xl', xl: 'text-xl md:text-2xl' } as Record<string, string>;
const BTN = { sm: 'sm', md: 'lg', lg: 'xl', xl: 'xl' } as const;
const safeHref = (h: string) => (/^\/[a-z0-9/-]*$/.test(h) ? h : '/');

export function CanvasItemView({ it }: { it: CanvasItem }) {
  const color = hex(it.color);
  const align = it.align === 'center' ? 'text-center' : it.align === 'right' ? 'text-right' : 'text-left';
  if (it.kind === 'heading') {
    return <h2 className={cn('font-display leading-tight font-semibold', HEADING[it.size] ?? HEADING.md, align, !color && 'text-[var(--pk-heading,var(--primary))]')} style={{ color }}>{it.text}</h2>;
  }
  if (it.kind === 'text') {
    return <p className={cn('leading-relaxed whitespace-pre-line', TEXT[it.size] ?? TEXT.md, align, it.bold && 'font-bold')} style={{ color }}>{it.text}</p>;
  }
  if (it.kind === 'image') {
    // eslint-disable-next-line @next/next/no-img-element
    return it.image ? <img src={it.image} alt={it.text} className="h-auto w-full rounded-xl object-cover" loading="lazy" /> : <div className="flex aspect-[4/3] items-center justify-center rounded-xl border-2 border-dashed bg-muted text-sm text-muted-foreground">Add an image</div>;
  }
  const size = BTN[it.size as keyof typeof BTN] ?? 'lg';
  const style = color ? { backgroundColor: color, borderColor: color, color: '#fff' } : undefined;
  const cls = cn(buttonVariants({ variant: 'brand', size }), 'w-full sm:w-auto');
  const wrap = cn('flex', it.align === 'center' ? 'justify-center' : it.align === 'right' ? 'justify-end' : 'justify-start');
  if (it.action === 'link') return <div className={wrap}><Link href={safeHref(it.href)} className={cls} style={style}>{it.text}</Link></div>;
  return <div className={wrap}><LeadButton source="page:canvas" className={cls} style={style}>{it.text}</LeadButton></div>;
}

/** Public page: absolute positions from tablet up; phones stack items top to bottom. */
export function CanvasView({ items, height }: { items: CanvasItem[]; height: string }) {
  const ordered = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  return (
    <>
      <div className="flex flex-col gap-5 md:hidden">{ordered.map((it, i) => <CanvasItemView key={i} it={it} />)}</div>
      <div className="relative hidden w-full md:block" style={{ height: canvasHeight(height) }}>
        {items.map((it, i) => (
          <div key={i} className="absolute" style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%` }}><CanvasItemView it={it} /></div>
        ))}
      </div>
    </>
  );
}
