'use client';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
export function CopyLink({ link, label, note }: { link: string; label: string; note?: string }) {
  const [done, setDone] = useState(false);
  return (<div className="linkbox" role="status">
    <strong>{label}</strong>
    <code>{link}</code>
    <button type="button" className="btn" onClick={async () => { try { await navigator.clipboard.writeText(link); setDone(true); setTimeout(() => setDone(false), 2500); } catch { /* the link stays selectable */ } }}>
      {done ? <><Check size={16} aria-hidden="true" />Copied</> : <><Copy size={16} aria-hidden="true" />Copy link</>}
    </button>
    <p>{note ?? 'Send it yourself by message or email. It is shown here for about a minute.'}</p>
  </div>);
}
