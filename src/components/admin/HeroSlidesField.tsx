'use client';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FileField } from './FileField';

type Row = { key: string; image: string; heading: string; text: string };
let n = 0;
const k = () => `slide-${++n}`;

/** Ordered list of hero slides. Each row posts heroSlides.<index>.image / .heading / .text in screen order. */
export function HeroSlidesField({ initial }: { initial: { image: string; heading: string; text: string }[] }) {
  const [rows, setRows] = useState<Row[]>(() => initial.map((s) => ({ ...s, key: k() })));
  const move = (i: number, d: number) => setRows((r) => {
    const j = i + d;
    if (j < 0 || j >= r.length) return r;
    const a = [...r]; [a[i], a[j]] = [a[j], a[i]]; return a;
  });

  return (
    <div className="grid gap-4">
      {rows.length === 0 && <p className="m-0 rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">No slides yet.</p>}
      {rows.map((row, i) => (
        <div key={row.key} className="grid gap-4 rounded-lg border bg-muted/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-sm font-semibold">Slide {i + 1}</strong>
            <div className="flex flex-wrap gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move slide ${i + 1} up`}><ArrowUp aria-hidden="true" />Up</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move slide ${i + 1} down`}><ArrowDown aria-hidden="true" />Down</Button>
              <Button type="button" variant="ghost" size="sm" className="text-destructive hover:bg-red-50 hover:text-destructive" onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))} aria-label={`Remove slide ${i + 1}`}><Trash2 aria-hidden="true" />Remove</Button>
            </div>
          </div>
          <FileField key={row.key} name={`heroSlides.${i}.image`} label="Image" defaultValue={row.image} />
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${row.key}-h`}>Heading</Label>
            <Input id={`${row.key}-h`} className="h-10 bg-background" name={`heroSlides.${i}.heading`} maxLength={200}
              defaultValue={row.heading} placeholder="e.g. Water treatment chemicals, made in Gujarat" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${row.key}-t`}>Text</Label>
            <Textarea id={`${row.key}-t`} className="bg-background" name={`heroSlides.${i}.text`} maxLength={500} rows={2}
              defaultValue={row.text} placeholder="One or two short lines under the heading." />
          </div>
        </div>
      ))}
      {rows.length < 10 && (
        <Button type="button" variant="outline" className="justify-self-start" onClick={() => setRows((r) => [...r, { key: k(), image: '', heading: '', text: '' }])}>
          <Plus aria-hidden="true" />Add slide
        </Button>
      )}
    </div>
  );
}
