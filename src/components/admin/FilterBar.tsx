import Link from 'next/link';
import { Search, SlidersHorizontal, X } from 'lucide-react';

type Chip = { key: string; label: string; count?: number };
/** Search + status chips + optional date range, all plain GET links/forms (works with no JS, same on phone and desktop). */
export function FilterBar({ base, sp, chips, chipKey = 'status', placeholder, dates = false, allLabel = 'All' }: {
  base: string; sp: Record<string, string | undefined>; chips?: Chip[]; chipKey?: string; placeholder?: string; dates?: boolean; allLabel?: string;
}) {
  const href = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams(); const all = { ...sp, ...over };
    for (const [k, v] of Object.entries(all)) if (v && ['q', 'from', 'to', chipKey].includes(k)) u.set(k, v);
    const qs = u.toString(); return qs ? `${base}?${qs}` : base;
  };
  const active = !!(sp.q || sp.from || sp.to || (chips && sp[chipKey]));
  const dateActive = !!(sp.from || sp.to);
  return (
    <div className="fbar">
      <form method="get" action={base} className="fbar-search" role="search">
        {chips && sp[chipKey] && <input type="hidden" name={chipKey} value={sp[chipKey]} />}
        <label className="sr" htmlFor="fq">Search</label>
        <Search size={18} aria-hidden="true" className="fbar-ic" />
        <input id="fq" name="q" type="search" defaultValue={sp.q ?? ''} placeholder={placeholder ?? 'Search'} enterKeyHint="search" />
        {dates && <details className="fbar-dates" open={dateActive}>
          <summary aria-label="Filter by date"><SlidersHorizontal size={16} aria-hidden="true" /><span>Dates</span>{dateActive && <i className="dot" aria-hidden="true" />}</summary>
          <div className="fbar-pop"><div className="field"><label htmlFor="ffrom">Received from</label><input id="ffrom" name="from" type="date" defaultValue={sp.from} /></div><div className="field"><label htmlFor="fto">to</label><input id="fto" name="to" type="date" defaultValue={sp.to} /></div><button className="btn btn-primary" type="submit">Apply</button></div>
        </details>}
        <button className="btn btn-primary fbar-go" type="submit">Search</button>
      </form>
      {chips && <nav className="chips" aria-label="Filter by status">
        <Link className="chip" href={href({ [chipKey]: undefined })} aria-current={!sp[chipKey] ? 'true' : undefined}>{allLabel}</Link>
        {chips.map((c) => <Link key={c.key} className="chip" href={href({ [chipKey]: c.key })} aria-current={sp[chipKey] === c.key ? 'true' : undefined}>{c.label}{c.count != null && <b>{c.count}</b>}</Link>)}
      </nav>}
      {active && <Link className="fbar-clear" href={base}><X size={14} aria-hidden="true" />Clear filters</Link>}
    </div>
  );
}
