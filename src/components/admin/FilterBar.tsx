'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';

type Opt = { key: string; label: string };
/**
 * Search box + one "Filters" button. The options live in a panel (a drop-down on desktop, a bottom sheet on phones),
 * and whatever is applied shows underneath as small chips you can remove. It is an ordinary GET form, so the URL is shareable.
 */
export function FilterBar({ base, sp, options, optionKey = 'status', optionLabel = 'Status', allLabel = 'All', placeholder, dates = false, dateLabel = 'Received' }: {
  base: string; sp: Record<string, string | undefined>; options?: Opt[]; optionKey?: string; optionLabel?: string; allLabel?: string; placeholder?: string; dates?: boolean; dateLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(sp[optionKey] ?? '');
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { setVal(sp[optionKey] ?? ''); }, [sp, optionKey]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', k); panel.current?.querySelector<HTMLElement>('input[type=radio]:checked, input')?.focus();
    return () => removeEventListener('keydown', k);
  }, [open]);
  const keep = (omit: string[]) => { const u = new URLSearchParams(); for (const k of ['q', 'from', 'to', optionKey]) if (sp[k] && !omit.includes(k)) u.set(k, sp[k]!); const s = u.toString(); return s ? `${base}?${s}` : base; };
  const chosen = options?.find((o) => o.key === sp[optionKey]);
  const fmt = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const applied: { k: string; label: string; omit: string[] }[] = [];
  if (chosen) applied.push({ k: 'o', label: `${optionLabel}: ${chosen.label}`, omit: [optionKey] });
  if (sp.from || sp.to) applied.push({ k: 'd', label: sp.from && sp.to ? `${fmt(sp.from)} to ${fmt(sp.to)}` : sp.from ? `From ${fmt(sp.from)}` : `Until ${fmt(sp.to!)}`, omit: ['from', 'to'] });
  if (sp.q) applied.push({ k: 'q', label: `“${sp.q}”`, omit: ['q'] });
  const hasPanel = !!options || dates;
  const count = applied.filter((a) => a.k !== 'q').length;
  return (
    <div className="fbar">
      <form method="get" action={base} className="fbar-search" role="search">
        <label className="sr" htmlFor="fq">Search</label>
        <Search size={18} aria-hidden="true" className="fbar-ic" />
        <input id="fq" name="q" type="search" defaultValue={sp.q ?? ''} placeholder={placeholder ?? 'Search'} enterKeyHint="search" />
        {hasPanel && <button type="button" className="fbar-btn" aria-expanded={open} aria-controls="fpanel" onClick={() => setOpen((v) => !v)}><SlidersHorizontal size={16} aria-hidden="true" /><span>Filters</span>{count > 0 && <b>{count}</b>}</button>}
        <button className="btn btn-primary fbar-go" type="submit">Search</button>
        {hasPanel && <>
          {open && <button type="button" className="fscrim" aria-label="Close filters" tabIndex={-1} onClick={() => setOpen(false)} />}
          <div id="fpanel" ref={panel} className="fpanel" hidden={!open} role="group" aria-label="Filters">
            <div className="fp-head"><strong>Filters</strong><button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}><X size={18} aria-hidden="true" /></button></div>
            {options && <fieldset className="fp-sec"><legend>{optionLabel}</legend>
              <div className="fp-list">
                <label className="fp-row"><input type="radio" name={optionKey} value="" checked={val === ''} onChange={() => setVal('')} /><span>{allLabel}</span></label>
                {options.map((o) => <label key={o.key} className="fp-row"><input type="radio" name={optionKey} value={o.key} checked={val === o.key} onChange={() => setVal(o.key)} /><span>{o.label}</span></label>)}
              </div></fieldset>}
            {dates && <fieldset className="fp-sec"><legend>{dateLabel}</legend>
              <div className="fp-dates"><div className="field"><label htmlFor="ffrom">From</label><input id="ffrom" name="from" type="date" defaultValue={sp.from} /></div><div className="field"><label htmlFor="fto">To</label><input id="fto" name="to" type="date" defaultValue={sp.to} /></div></div></fieldset>}
            <div className="fp-foot"><Link href={keep(['from', 'to', optionKey])} className="btn btn-ghost" onClick={() => setOpen(false)}>Reset</Link><button className="btn btn-primary" type="submit" onClick={() => setOpen(false)}>Show results</button></div>
          </div></>}
      </form>
      {applied.length > 0 && <div className="applied" aria-label="Applied filters">
        {applied.map((a) => <Link key={a.k} className="achip" href={keep(a.omit)} aria-label={`Remove ${a.label}`}><span>{a.label}</span><X size={14} aria-hidden="true" /></Link>)}
        {applied.length > 1 && <Link className="fbar-clear" href={base}>Clear all</Link>}
      </div>}
    </div>
  );
}
