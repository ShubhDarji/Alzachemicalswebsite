'use client';
import { useId } from 'react';
import { Check, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { HEX, SWATCHES } from './color';

/** Puck custom field: brand swatches, any custom colour, or "Default" (empty = theme colour). */
export function ColorField({ label, value, onChange, readOnly }: { label: string; value: string; onChange: (v: string) => void; readOnly?: boolean }) {
  const id = useId();
  const v = value ?? '';
  return (
    <div className="grid gap-2">
      <span id={id} className="text-sm font-medium">{label}</span>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-1.5">
        <button
          type="button" role="radio" aria-checked={!v} disabled={readOnly} onClick={() => onChange('')} title="Default (theme)"
          className={cn('flex size-7 items-center justify-center rounded-md border bg-background text-muted-foreground', !v && 'ring-2 ring-ring ring-offset-1')}
        >
          <X className="size-3.5" aria-hidden="true" /><span className="sr-only">Default</span>
        </button>
        {SWATCHES.map((s) => {
          const on = v.toLowerCase() === s.value;
          return (
            <button
              key={s.value} type="button" role="radio" aria-checked={on} disabled={readOnly} onClick={() => onChange(s.value)} title={s.name}
              className={cn('flex size-7 items-center justify-center rounded-md border', on && 'ring-2 ring-ring ring-offset-1')}
              style={{ backgroundColor: s.value }}
            >
              {on && <Check className={cn('size-3.5', ['#ffffff', '#f6f7f9', '#ecedf8', '#fdecec'].includes(s.value) ? 'text-foreground' : 'text-white')} aria-hidden="true" />}
              <span className="sr-only">{s.name}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color" aria-label={`${label}: custom colour`} disabled={readOnly}
          value={HEX.test(v) ? v : '#2b2d7c'} onChange={(e) => onChange(e.target.value)}
          className="h-9 w-11 cursor-pointer rounded-md border bg-background p-1"
        />
        <Input
          aria-label={`${label}: colour code`} placeholder="Default" value={v} disabled={readOnly} maxLength={7}
          onChange={(e) => { const x = e.target.value.trim(); if (x === '' || /^#[0-9a-f]{0,6}$/i.test(x)) onChange(x); }}
          className="h-9 font-mono text-sm"
        />
      </div>
    </div>
  );
}
