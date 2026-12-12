'use client';
import { useId, useState } from 'react';
import { Search } from 'lucide-react';

export type VenuePick = { venue_name: string; venue_address: string; venue_town: string; venue_postcode: string };
type Hit = VenuePick & { label: string };

/** "Find the venue" search (OpenStreetMap via our /api/address). Searches when asked, shows a short list, fills the fields on pick. */
export function VenueFinder({ onPick, label = 'Find the venue', hint = 'Type the venue name or an address and search. You can edit anything below.' }: { onPick: (p: VenuePick) => void; label?: string; hint?: string }) {
  const id = useId(); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [hits, setHits] = useState<Hit[] | null>(null); const [msg, setMsg] = useState('');
  async function search() {
    const t = q.trim(); if (t.length < 3) { setMsg('Type at least 3 characters.'); setHits(null); return; }
    setBusy(true); setMsg(''); setHits(null);
    try {
      const r = await (await fetch(`/api/address?q=${encodeURIComponent(t)}`)).json();
      if (r.ok) { setHits(r.hits); if (!r.hits.length) setMsg('No matches. Fill the fields in by hand below.'); }
      else setMsg(r.error === 'rate' ? 'Too many searches. Fill the fields in by hand for now.' : 'Search is not available right now. Fill the fields in by hand below.');
    } catch { setMsg('Search is not available right now. Fill the fields in by hand below.'); }
    setBusy(false);
  }
  return (
    <div className="vf">
      <label htmlFor={id}>{label}</label>
      <div className="vf-row">
        <input id={id} type="search" enterKeyHint="search" autoComplete="off" placeholder="e.g. The Grove Watford" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); void search(); } }} />
        <button type="button" className="vf-go" onClick={() => void search()} disabled={busy} aria-label="Search"><Search size={18} aria-hidden="true" /><span>{busy ? 'Searching…' : 'Search'}</span></button>
      </div>
      {!hits && !msg && <p className="vf-hint">{hint}</p>}
      {msg && <p className="vf-hint" role="status">{msg}</p>}
      {hits && hits.length > 0 && <ul className="vf-list" aria-label="Matches">{hits.map((h) => <li key={h.label}><button type="button" onClick={() => { onPick(h); setHits(null); setMsg('Filled in below. Check it looks right.'); }}><b>{h.venue_name || h.venue_address || h.venue_town}</b><span>{[h.venue_name && h.venue_address, h.venue_town, h.venue_postcode].filter(Boolean).join(' · ')}</span></button></li>)}</ul>}
    </div>
  );
}
