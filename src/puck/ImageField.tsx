'use client';
import { useId, useRef, useState } from 'react';
import { ImageIcon, ImageUp, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

/** Puck custom field: upload an image to /api/admin/upload (Cloudinary) and store its URL. */
export function ImageField({ value, onChange, label, readOnly }: { value: string; onChange: (v: string) => void; label: string; readOnly?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  async function upload(file: File) {
    setErr('');
    if (file.size > 5 * 1024 * 1024) { setErr('Image is too large. The limit is 5 MB.'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed. Try again.');
      if (data.url.endsWith('.pdf')) throw new Error('That file is a PDF. Choose a PNG, JPG, WebP or GIF image.');
      onChange(data.url);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Upload failed. Try again.'); } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-xs font-semibold text-foreground">{label}</Label>
      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-md border bg-muted">
        {value
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={value} alt="" className="size-full object-cover" />
          : <span className="flex flex-col items-center gap-1 text-xs text-muted-foreground"><ImageIcon className="size-5" aria-hidden="true" />No image yet</span>}
      </div>
      <input ref={input} id={id} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden disabled={busy || readOnly}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" className="flex-1" disabled={busy || readOnly} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImageUp aria-hidden="true" />}
          {busy ? 'Uploading...' : value ? 'Replace image' : 'Upload image'}
        </Button>
        {value && (
          <Button type="button" size="sm" variant="ghost" disabled={busy || readOnly} onClick={() => onChange('')}>
            <Trash2 aria-hidden="true" />Remove
          </Button>
        )}
      </div>
      {err && <p className="text-xs text-destructive" role="alert">{err}</p>}
    </div>
  );
}
