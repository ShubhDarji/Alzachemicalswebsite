'use client';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/** Name + slug. The slug follows the name until the user edits it. */
export function SlugFields({ defaultName, defaultSlug, basePath }: { defaultName: string; defaultSlug: string; basePath: string }) {
  const [name, setName] = useState(defaultName);
  const [slug, setSlug] = useState(defaultSlug);
  const [touched, setTouched] = useState(Boolean(defaultSlug));
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input
          className="h-10 bg-background" id="name" name="name" required minLength={2} maxLength={120} value={name}
          onChange={(e) => { setName(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="slug">URL slug</Label>
        <div className="flex items-stretch">
          <span className="flex items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm whitespace-nowrap text-muted-foreground" aria-hidden="true">{basePath}</span>
          <Input
            className="h-10 rounded-l-none bg-background" id="slug" name="slug" maxLength={80} value={slug} pattern="[a-z0-9]+(-[a-z0-9]+)*"
            aria-describedby="slug-hint"
            onChange={(e) => { setSlug(e.target.value); setTouched(e.target.value !== ''); }}
          />
        </div>
        <p id="slug-hint" className="m-0 text-[0.8125rem] leading-snug text-muted-foreground">Lowercase letters, numbers and dashes. Changing it changes the page address ({basePath}your-slug).</p>
      </div>
    </>
  );
}
