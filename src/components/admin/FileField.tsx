'use client';
import { useRef, useState } from 'react';
import { FileText, Loader2, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Image or PDF field: hidden input carries the URL; upload goes to /api/admin/upload. */
export function FileField({
  name, label, defaultValue = '', kind = 'image', hint,
}: { name: string; label: string; defaultValue?: string; kind?: 'image' | 'pdf'; hint?: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const id = `ff-${name.replace(/\W/g, '-')}`;

  async function upload(file: File) {
    setErr('');
    const max = kind === 'pdf' ? 20 : 5;
    if (file.size > max * 1024 * 1024) { setErr(`File is too large. The limit is ${max} MB.`); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed. Please try again.');
      if (kind === 'pdf' ? !data.url.endsWith('.pdf') : data.url.endsWith('.pdf')) throw new Error(kind === 'pdf' ? 'Please choose a PDF file.' : 'Please choose an image (PNG, JPG, WebP or GIF).');
      setUrl(data.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-2" role="group" aria-labelledby={`${id}-l`}>
      <span className="text-sm leading-none font-medium" id={`${id}-l`}>{label}</span>
      <div className="flex flex-wrap items-center gap-4">
        {kind === 'image' ? (
          url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img className="block h-20 w-30 rounded-lg border bg-muted object-cover" src={url} alt="" />
            : <div aria-hidden="true" className="flex h-20 w-30 items-center justify-center rounded-lg border border-dashed bg-muted text-xs text-muted-foreground">No image</div>
        ) : (
          <div className="flex min-w-40 items-center gap-2 text-sm">
            <FileText className="size-5 text-muted-foreground" aria-hidden="true" />
            {url
              ? <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">View current PDF</a>
              : <span className="text-muted-foreground">No PDF uploaded</span>}
          </div>
        )}
        <div className="flex gap-2">
          <input type="hidden" name={name} value={url} />
          <input
            ref={input} id={id} type="file" className="sr-only" tabIndex={-1} aria-hidden="true"
            accept={kind === 'pdf' ? 'application/pdf' : 'image/png,image/jpeg,image/webp,image/gif'}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }}
          />
          <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()} aria-describedby={`${id}-l`}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
            {busy ? 'Uploading...' : url ? 'Replace' : 'Upload'}
          </Button>
          {url && (
            <Button type="button" variant="ghost" className="text-muted-foreground" disabled={busy} onClick={() => setUrl('')} aria-describedby={`${id}-l`}>
              <X aria-hidden="true" />Remove
            </Button>
          )}
        </div>
      </div>
      {hint && <p className="m-0 text-[0.8125rem] leading-snug text-muted-foreground">{hint}</p>}
      {err && <p className="m-0 text-sm font-medium text-destructive" role="alert">{err}</p>}
    </div>
  );
}
