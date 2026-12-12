'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera } from 'lucide-react';
import { Avatar } from './Avatar';

/** Shrinks the chosen picture to a 256px square in the browser before uploading it. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height), c = document.createElement('canvas'); c.width = c.height = 256;
  c.getContext('2d')!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('x'))), 'image/jpeg', 0.85));
}
export function PhotoEditor({ id, name, has }: { id: string; name: string; has: boolean }) {
  const r = useRouter(); const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const send = async (init: RequestInit) => { setBusy(true); setMsg(''); try { const res = await fetch('/api/avatar', init); const j = await res.json(); if (!j.ok) setMsg(j.error ?? 'Something went wrong.'); else r.refresh(); } catch { setMsg('Could not upload. Check your connection and try again.'); } setBusy(false); };
  const pick = async (f?: File) => { if (!f) return; try { const b = await shrink(f); const fd = new FormData(); fd.append('photo', b, 'me.jpg'); await send({ method: 'POST', body: fd }); } catch { setMsg('Please choose a JPG, PNG or WebP photo.'); } if (input.current) input.current.value = ''; };
  return (<div className="photo-ed">
    <Avatar id={id} name={name} has={has} size={72} />
    <div className="photo-t"><strong>Your photo</strong><span className="muted small">Shown next to your name for the team. Not shown to customers.</span>
      <div className="row" style={{ gap: 8, marginTop: 8 }}>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr" id="photo-file" onChange={(e) => pick(e.target.files?.[0])} />
        <label htmlFor="photo-file" className={`btn btn-ghost btn-sm${busy ? ' is-busy' : ''}`}><Camera size={16} aria-hidden="true" />{has ? 'Change photo' : 'Add a photo'}</label>
        {has && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => send({ method: 'DELETE' })}>Remove</button>}
      </div>
      {msg && <p className="err small" role="alert">{msg}</p>}
    </div>
  </div>);
}
