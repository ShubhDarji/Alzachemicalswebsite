'use client';
/**
 * Puck `overrides.fieldTypes`: render Puck's built-in text, textarea, number, select and radio
 * fields with shadcn controls. Puck passes the tracked value and onChange; we render label + control.
 * Option values can be strings, numbers or booleans, so controls key options by index.
 */
import type { Overrides, FieldProps } from '@puckeditor/core';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';

type Opt = { label: string; value: unknown };
type P = FieldProps<{ type: string; label?: string; placeholder?: string; min?: number; max?: number; step?: number; options?: readonly Opt[] }> & { name: string; label?: string };

function Shell({ id, label, el = 'label', children }: { id?: string; label?: string; el?: 'label' | 'div'; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      {label && (el === 'label'
        ? <Label htmlFor={id} className="text-xs font-semibold text-foreground">{label}</Label>
        : <span id={id ? `${id}-label` : undefined} className="text-xs font-semibold text-foreground">{label}</span>)}
      {children}
    </div>
  );
}

const labelOf = (p: P) => p.field.label ?? p.label ?? p.name;
const indexOf = (options: readonly Opt[], v: unknown) => options.findIndex((o) => o.value === v);

function TextInput(p: P) {
  return (
    <Shell id={p.id} label={labelOf(p)}>
      <Input id={p.id} name={p.name} autoComplete="off" className="h-9 bg-background" value={p.value ?? ''} placeholder={p.field.placeholder}
        readOnly={p.readOnly} onChange={(e) => p.onChange(e.currentTarget.value)} />
    </Shell>
  );
}

function NumberInput(p: P) {
  const { min, max, step } = p.field;
  return (
    <Shell id={p.id} label={labelOf(p)}>
      <Input id={p.id} name={p.name} type="number" className="h-9 bg-background" value={p.value ?? ''} min={min} max={max} step={step}
        readOnly={p.readOnly} placeholder={p.field.placeholder}
        onChange={(e) => {
          const n = Number(e.currentTarget.value);
          if (Number.isNaN(n) || (min !== undefined && n < min) || (max !== undefined && n > max)) return;
          p.onChange(n);
        }} />
    </Shell>
  );
}

function TextareaInput(p: P) {
  return (
    <Shell id={p.id} label={labelOf(p)}>
      <Textarea id={p.id} name={p.name} rows={4} className="min-h-24 bg-background" value={p.value ?? ''} placeholder={p.field.placeholder}
        readOnly={p.readOnly} onChange={(e) => p.onChange(e.currentTarget.value)} />
    </Shell>
  );
}

function SelectInput(p: P) {
  const options = p.field.options ?? [];
  const i = indexOf(options, p.value);
  return (
    <Shell id={p.id} label={labelOf(p)}>
      <Select value={i >= 0 ? String(i) : undefined} disabled={p.readOnly} onValueChange={(v) => p.onChange(options[Number(v)]?.value)}>
        <SelectTrigger id={p.id} className="h-9 w-full bg-background"><SelectValue placeholder="Choose..." /></SelectTrigger>
        <SelectContent className="z-[1000]">
          {options.map((o, k) => <SelectItem key={k} value={String(k)}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </Shell>
  );
}

function RadioInput(p: P) {
  const options = p.field.options ?? [];
  const i = indexOf(options, p.value);
  return (
    <Shell id={p.id} label={labelOf(p)} el="div">
      <RadioGroup aria-labelledby={p.id ? `${p.id}-label` : undefined} value={i >= 0 ? String(i) : ''} disabled={p.readOnly}
        onValueChange={(v) => p.onChange(options[Number(v)]?.value)}
        className={cn('flex flex-wrap gap-1.5')}>
        {options.map((o, k) => {
          const rid = `${p.id ?? p.name}-${k}`;
          return (
            <Label key={k} htmlFor={rid}
              className="flex h-8 cursor-pointer items-center gap-2 rounded-md border bg-background px-2.5 text-xs font-medium has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-secondary has-[[data-state=checked]]:text-primary">
              <RadioGroupItem id={rid} value={String(k)} />
              {o.label}
            </Label>
          );
        })}
      </RadioGroup>
    </Shell>
  );
}

export const fieldTypes = {
  text: TextInput,
  number: NumberInput,
  textarea: TextareaInput,
  select: SelectInput,
  radio: RadioInput,
} as unknown as Overrides['fieldTypes'];
