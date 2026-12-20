'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { LeadButton } from '@/components/LeadProvider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { btnXl, container, eyebrowLight, focusRingLight } from './styles';

export type HeroSlide = { image: string; heading: string; text: string };

/**
 * The whole home hero as a carousel: each slide is a full-width photo with its own heading and text.
 * Autoplays every 6 s, pauses on hover, keyboard focus or while dragging. Swipe on touch, drag with
 * the mouse, or use the arrows, dots and arrow keys. Honours reduced motion.
 * Kept as a crossfade (not the embla Carousel) so slides stack in one grid cell, only the first
 * slide carries the page h1, and inactive slides are inert.
 */
export function HeroSlider({ slides, eyebrow, cta, phone }: { slides: HeroSlide[]; eyebrow: string; cta: string; phone: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  // Swipe / drag: works with touch, pen and mouse. The slide follows the pointer, then changes or snaps back.
  const drag = useRef<{ x: number; y: number; t: number; id: number; horizontal: boolean | null } | null>(null);
  const moved = useRef(false);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const n = slides.length;
  const wrap = useCallback((x: number) => ((x % n) + n) % n, [n]);
  const step = useCallback((d: number) => setI((x) => wrap(x + d)), [wrap]);
  const tel = phone.replace(/[^\d+]/g, '');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  function onDown(e: React.PointerEvent<HTMLElement>) {
    if (n < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // Let the dots and arrows work as plain buttons.
    if ((e.target as HTMLElement).closest('[data-carousel-control]')) return;
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, horizontal: null };
    moved.current = false;
  }

  function onMove(e: React.PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const x = e.clientX - d.x, y = e.clientY - d.y;
    if (d.horizontal === null) {
      if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
      d.horizontal = Math.abs(x) > Math.abs(y);
      if (!d.horizontal) { drag.current = null; return; } // vertical: let the page scroll
      // Keep getting moves outside the hero. Can fail if the pointer already ended; dragging still works.
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer gone */ }
      setDragging(true);
    }
    moved.current = true;
    setDx(x);
  }

  function onUp(e: React.PointerEvent<HTMLElement>) {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !d.horizontal) return;
    const x = e.clientX - d.x;
    const fast = Math.abs(x) / Math.max(1, performance.now() - d.t) > 0.5; // a quick flick counts
    if (Math.abs(x) > 60 || (fast && Math.abs(x) > 20)) step(x < 0 ? 1 : -1);
    setDx(0);
    setDragging(false);
  }

  function onCancel() {
    drag.current = null;
    setDx(0);
    setDragging(false);
  }

  useEffect(() => {
    if (n < 2 || paused || dragging || reduced) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused, dragging, reduced]);

  return (
    <section
      className={cn(
        'relative grid touch-pan-y overflow-hidden bg-[linear-gradient(135deg,var(--brand-dark)_0%,var(--brand)_100%)] text-white',
        n > 1 && 'cursor-grab select-none',
        dragging && 'cursor-grabbing [&_a]:pointer-events-none [&_button]:pointer-events-none',
      )}
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={(e) => { if ((e.target as HTMLElement).matches(':focus-visible')) setPaused(true); }}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
      // A drag must not also click the button it started on.
      onClickCapture={(e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } }}
      onDragStart={(e) => e.preventDefault()}
    >
      {slides.map((s, k) => {
        const active = k === i;
        const Heading = k === 0 ? 'h1' : 'h2'; // one h1 on the page
        return (
          <div
            key={k}
            className={cn(
              'group/slide relative col-start-1 row-start-1 flex min-h-[600px] items-start sm:min-h-[540px] sm:items-center min-[900px]:min-h-[620px]',
              'motion-reduce:[transition:none]',
              active ? 'visible z-[1] opacity-100 [transition:opacity_.7s_ease,visibility_0s]' : 'invisible opacity-0 [transition:opacity_.7s_ease,visibility_0s_linear_.7s]',
              // Overlay: vertical on phones, left-to-right from 600px.
              "after:pointer-events-none after:absolute after:inset-0 after:content-['']",
              'after:bg-[linear-gradient(180deg,rgba(30,31,92,0.88)_0%,rgba(30,31,92,0.8)_60%,rgba(30,31,92,0.6)_100%)]',
              'sm:after:bg-[linear-gradient(90deg,rgba(30,31,92,0.94)_0%,rgba(30,31,92,0.78)_50%,rgba(30,31,92,0.35)_100%)]',
            )}
            data-active={active || undefined}
            aria-hidden={!active}
            inert={!active}
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}`}
          >
            {s.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className={cn(
                  'absolute inset-0 size-full object-cover transition-transform duration-[7s] ease-out motion-reduce:transition-none motion-reduce:scale-100',
                  active ? 'scale-100' : 'scale-[1.04]',
                )}
                src={s.image}
                alt=""
                loading={k === 0 ? 'eager' : 'lazy'}
                fetchPriority={k === 0 ? 'high' : 'auto'}
                draggable={false}
              />
            )}
            <div
              className={cn(container, 'relative z-[1] pt-14 pb-24 min-[900px]:pt-24 min-[900px]:pb-[120px]', !dragging && 'transition-transform duration-300 ease-out')}
              style={active && dx ? { transform: `translateX(${dx * 0.5}px)`, opacity: 1 - Math.min(0.4, Math.abs(dx) / 600) } : undefined}
            >
              <div className="max-w-[640px]">
                {eyebrow && <p className={eyebrowLight}>{eyebrow}</p>}
                <Heading className="mb-[0.45em] max-w-[18ch] font-display text-[clamp(2.125rem,1.5rem+2.8vw,3.5rem)] leading-[1.12] font-semibold text-white">
                  {s.heading}
                </Heading>
                {s.text && <p className="mb-7 max-w-[56ch] text-lg text-[#dcdcf2]">{s.text}</p>}
                <div className="flex flex-wrap gap-3">
                  <LeadButton source={`home:hero:slide-${k + 1}`} size="xl" className={cn(btnXl, 'w-full min-[480px]:w-auto', focusRingLight)}>
                    {cta}
                  </LeadButton>
                  <Button asChild variant="outline-light" size="xl" className={cn(btnXl, 'w-full min-[480px]:w-auto', focusRingLight)}>
                    <Link href="/products">Browse products</Link>
                  </Button>
                </div>
                <p className="mt-5 text-[0.9375rem] text-[#c9cbe8]">
                  Prefer to talk?{' '}
                  <a className={cn('rounded-sm font-bold text-white underline underline-offset-[3px]', focusRingLight)} href={`tel:${tel}`}>
                    Call {phone}
                  </a>
                </p>
              </div>
            </div>
          </div>
        );
      })}
      {n > 1 && (
        <div data-carousel-control className={cn(container, 'absolute inset-x-0 bottom-5 z-[2] flex items-center justify-center gap-4 sm:justify-between min-[900px]:bottom-10')}>
          <div className="flex gap-2">
            {slides.map((_, k) => (
              <button
                key={k}
                type="button"
                aria-label={`Show slide ${k + 1}`}
                aria-current={k === i}
                onClick={() => setI(k)}
                className={cn(
                  'h-2.5 cursor-pointer rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none',
                  k === i ? 'w-7 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/70',
                  focusRingLight,
                )}
              />
            ))}
          </div>
          <div className="hidden gap-2 sm:flex">
            <Button variant="outline-light" size="icon" className={cn('size-11 rounded-full bg-white/12 hover:bg-white hover:text-primary [&_svg:not([class*=size-])]:size-5', focusRingLight)} aria-label="Previous slide" onClick={() => step(-1)}>
              <ChevronLeftIcon aria-hidden="true" />
            </Button>
            <Button variant="outline-light" size="icon" className={cn('size-11 rounded-full bg-white/12 hover:bg-white hover:text-primary [&_svg:not([class*=size-])]:size-5', focusRingLight)} aria-label="Next slide" onClick={() => step(1)}>
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
