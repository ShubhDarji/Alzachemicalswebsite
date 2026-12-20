'use client';
/**
 * Free canvas (editor only): drag items anywhere with the mouse, drag the right edge to resize.
 * Positions are stored as percentages, so the layout scales with the screen. Phones stack the items.
 */
import { useEffect, useRef, useState } from 'react';
import { registerOverlayPortal, useGetPuck, type Data } from '@puckeditor/core';
import { GripVertical } from 'lucide-react';
import { CanvasItemView, canvasHeight, type CanvasItem } from './canvas-view';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round = (n: number) => Math.round(n * 10) / 10;

/** Replace one block's `items` prop anywhere in the page tree (including inside columns). */
function setItems(data: Data, id: string, items: CanvasItem[]): Data {
  const walk = (content: unknown): unknown => Array.isArray(content)
    ? content.map((b) => {
      if (!b || typeof b !== 'object') return b;
      const block = b as { props: Record<string, unknown> };
      if (block.props?.id === id) return { ...block, props: { ...block.props, items } };
      const props = { ...block.props };
      for (const [k, v] of Object.entries(props)) if (Array.isArray(v)) props[k] = walk(v);
      return { ...block, props };
    })
    : content;
  return { ...data, content: walk(data.content) as Data['content'] };
}

export function FreeCanvasEditing({ id, items, height, children }: { id: string; items: CanvasItem[]; height: string; children?: React.ReactNode }) {
  const getPuck = useGetPuck();
  const box = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<CanvasItem[] | null>(null);
  const shown = draft ?? items;

  function start(e: PointerEvent, i: number, mode: 'move' | 'resize') {
    e.preventDefault();
    e.stopPropagation();
    const rect = box.current!.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    const base = items.map((x) => ({ ...x }));
    let next = base;
    const move = (ev: PointerEvent) => {
      const dx = ((ev.clientX - sx) / rect.width) * 100;
      const dy = ((ev.clientY - sy) / rect.height) * 100;
      next = base.map((it, j) => {
        if (j !== i) return it;
        if (mode === 'resize') return { ...it, w: round(clamp(it.w + dx, 5, 100 - it.x)) };
        return { ...it, x: round(clamp(it.x + dx, 0, 100 - it.w)), y: round(clamp(it.y + dy, 0, 97)) };
      });
      setDraft(next);
    };
    // The editor preview is an iframe: listen on the document the canvas lives in, not the parent window.
    const doc = box.current!.ownerDocument;
    const up = () => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      const puck = getPuck();
      puck.dispatch({ type: 'setData', data: (prev: Data) => setItems(prev, id, next) });
      setDraft(null);
    };
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
  }

  return (
    <div ref={box} className="relative w-full" style={{ height: canvasHeight(height) }}>
      {children}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 border border-dashed border-primary/30 [background-image:linear-gradient(to_right,rgb(43_45_124/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(43_45_124/0.06)_1px,transparent_1px)] [background-size:10%_10%]" />
      {shown.map((it, i) => (
        <Movable key={i} it={it} onMove={(e) => start(e, i, 'move')} onResize={(e) => start(e, i, 'resize')} />
      ))}
    </div>
  );
}

function Movable({ it, onMove, onResize }: { it: CanvasItem; onMove: (e: PointerEvent) => void; onResize: (e: PointerEvent) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLSpanElement>(null);
  const handlers = useRef({ onMove, onResize });
  useEffect(() => { handlers.current = { onMove, onResize }; });
  // Lets the mouse reach this item above Puck's selection overlay. Native listeners, because the
  // preview is an iframe that React's own event system does not always see.
  useEffect(() => {
    const el = ref.current, g = grip.current;
    if (!el || !g) return;
    // Capture phase and registered first, so Puck's overlay handling cannot swallow the press.
    const down = (e: PointerEvent) => (g.contains(e.target as Node) ? handlers.current.onResize(e) : handlers.current.onMove(e));
    el.addEventListener('pointerdown', down, true);
    const unregister = registerOverlayPortal(el, { disableDrag: true });
    return () => { el.removeEventListener('pointerdown', down, true); unregister?.(); };
  }, []);
  return (
    <div
      ref={ref}
      className="group absolute cursor-move touch-none rounded outline-1 outline-transparent hover:outline-dashed hover:outline-brand-red"
      style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%` }}
    >
      <span className="absolute -top-5 left-0 hidden items-center gap-0.5 rounded bg-brand-red px-1 text-[10px] text-white group-hover:flex">
        <GripVertical className="size-3" aria-hidden="true" />Drag to move
      </span>
      <div className="pointer-events-none"><CanvasItemView it={it} /></div>
      <span
        ref={grip}
        role="presentation"
        className="absolute top-1/2 -right-1.5 hidden h-8 w-3 -translate-y-1/2 cursor-ew-resize rounded-sm bg-brand-red group-hover:block"
        title="Drag to resize"
      />
    </div>
  );
}
