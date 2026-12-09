import { requireOwner } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { listPackages } from '@/lib/queries';
import { Flash } from '@/components/admin/bits';
import { gbp } from '@/lib/format';
import { savePackage } from '../../actions';
export const metadata = { title: 'Packages' };

function PkgForm({ p }: { p?: any }) {
  return (
    <form action={savePackage} className="form">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="row2"><div className="field"><label htmlFor={`n${p?.id ?? 'new'}`}>Name</label><input id={`n${p?.id ?? 'new'}`} name="name" type="text" required defaultValue={p?.name} /></div>
        <div className="field"><label htmlFor={`h${p?.id ?? 'new'}`}>Duration (hours)</label><input id={`h${p?.id ?? 'new'}`} name="hours" type="number" step="0.5" min="0.5" required defaultValue={p ? p.duration_minutes / 60 : ''} /></div></div>
      <div className="row2"><div className="field"><label htmlFor={`p${p?.id ?? 'new'}`}>Price (£) — leave empty for “Enquire for pricing”</label><input id={`p${p?.id ?? 'new'}`} name="price" type="number" step="0.01" min="0" defaultValue={p?.price_pence != null ? p.price_pence / 100 : ''} /></div>
        <div className="field"><label htmlFor={`o${p?.id ?? 'new'}`}>Display order</label><input id={`o${p?.id ?? 'new'}`} name="sort" type="number" defaultValue={p?.sort_order ?? 0} /></div></div>
      <div className="field"><label htmlFor={`s${p?.id ?? 'new'}`}>Short description (only verified inclusions)</label><input id={`s${p?.id ?? 'new'}`} name="summary" type="text" defaultValue={p?.summary} /></div>
      <div className="row"><label className="check"><input type="checkbox" name="published" defaultChecked={p?.published} />Published on the website</label>{p && <label className="check"><input type="checkbox" name="archived" defaultChecked={p.archived} />Archived</label>}<button className="btn btn-ghost" type="submit">{p ? 'Save' : 'Add package'}</button></div>
    </form>
  );
}
export default async function Packages({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireOwner();
  const rows = await asMember(m.userId, ['owner'], listPackages);
  return (<>
    <div className="ad-head"><h1>Packages</h1></div><Flash ok={sp.ok} error={sp.error} />
    <div className="notice warn flash">Nothing is public until you tick <strong>Published</strong>. Prices must be approved by the business first — historical offers are not verified current prices. Changing a package never rewrites existing enquiries or bookings.</div>
    <div className="stack">{rows.map((p: any) => (<section className="ad-card" key={p.id}><div className="row" style={{ marginBottom: 8 }}><h2>{p.name}</h2>{p.archived ? <span className="pill off">Archived</span> : p.published ? <span className="pill ok">Published</span> : <span className="pill warn">Draft — not public</span>}<span className="muted">{p.duration_minutes / 60}h · {p.price_pence != null ? gbp(p.price_pence) : 'Enquire for pricing'}</span></div><PkgForm p={p} /></section>))}
      <section className="ad-card"><h2 style={{ marginBottom: 8 }}>Add a package</h2><PkgForm /></section></div>
  </>);
}
