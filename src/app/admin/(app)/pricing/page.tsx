import { requireManager } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { fDateTime } from '@/lib/format';
import { Flash } from '@/components/admin/bits';
import { deleteHireOption, saveHireOption } from '../../actions';
export const metadata = { title: 'Pricing' };

type Row = { hours: number; plain_pence: number; led_pence: number | null; published: boolean; sort_order: number; updated_at: Date };
const pounds = (p: number | null) => (p == null ? '' : String(p / 100));

function PriceForm({ r, isOwner }: { r?: Row; isOwner: boolean }) {
  const id = r ? `h${r.hours}` : 'hnew';
  return (
    <form action={saveHireOption} className="form price-form">
      <fieldset disabled={!isOwner} className="price-fields">
        {r ? <input type="hidden" name="hours" value={r.hours} /> : <div className="field"><label htmlFor={`${id}-hours`}>Length (hours)</label><input id={`${id}-hours`} name="hours" type="number" min="1" max="24" step="1" required /></div>}
        <div className="field"><label htmlFor={`${id}-plain`}>{r ? 'Without LED enclosure (£)' : 'Price without LED enclosure (£)'}</label><input id={`${id}-plain`} name="plain" type="number" min="0" step="0.01" required defaultValue={r ? pounds(r.plain_pence) : ''} /></div>
        <div className="field"><label htmlFor={`${id}-led`}>With LED enclosure (£) <span className="muted">optional</span></label><input id={`${id}-led`} name="led" type="number" min="0" step="0.01" defaultValue={r ? pounds(r.led_pence) : ''} /></div>
        <div className="field"><label htmlFor={`${id}-sort`}>Order</label><input id={`${id}-sort`} name="sort" type="number" step="1" defaultValue={r?.sort_order ?? ''} /></div>
        <label className="check"><input type="checkbox" name="published" defaultChecked={r ? r.published : true} />Show on the website</label>
        {isOwner && <button className="btn btn-primary" type="submit">{r ? 'Save changes' : 'Add this length'}</button>}
      </fieldset>
    </form>
  );
}

export default async function Pricing({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams; const m = await requireManager(); const isOwner = m.role === 'owner';
  const rows = await asMember(m.userId, ['owner', 'manager'], async (c) => (await c.query<Row>(`select hours, plain_pence, led_pence, published, sort_order, updated_at from app.hire_options order by sort_order, hours`)).rows);
  const history = await asMember(m.userId, ['owner', 'manager'], async (c) => (await c.query(`select a.created_at, a.action, a.metadata, s.display_name from app.activity a left join app.staff_members s on s.id = a.actor_id where a.action like 'pricing.%' order by a.created_at desc limit 8`)).rows);
  return (<>
    <div className="pt-head"><div><h1>Pricing</h1><p className="muted">These prices appear on the home page, the packages page and the booking form. Changes go live within a minute.</p></div></div>
    <Flash ok={sp.ok} error={sp.error} />
    {!isOwner && <div className="notice flash">Only the owner can change prices. You can see what is live here.</div>}
    <div className="stack">
      {rows.length === 0 && <div className="notice warn flash">No prices are published. Visitors will see “Get a quote” instead.</div>}
      {rows.map((r) => (
        <section className="pt-card" key={r.hours}>
          <div className="row price-head"><h2>{r.hours} {r.hours === 1 ? 'hour' : 'hours'}</h2>{r.published ? <span className="pill ok">Live</span> : <span className="pill off">Hidden</span>}<span className="muted small">Updated {fDateTime(r.updated_at)}</span></div>
          <PriceForm r={r} isOwner={isOwner} />
          {isOwner && <form action={deleteHireOption} className="price-del"><input type="hidden" name="hours" value={r.hours} /><button className="btn btn-sm btn-danger" type="submit">Remove this length</button></form>}
        </section>))}
      {isOwner && <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Add a length of hire</h2><PriceForm isOwner /></section>}
      <section className="pt-card"><h2 style={{ marginBottom: 8 }}>Recent price changes</h2>
        {history.length === 0 ? <div className="empty">No changes yet.</div> : <ul className="hist">{history.map((h: any, i: number) => <li key={i}><time>{fDateTime(h.created_at)}</time> {h.display_name ?? 'Someone'} {h.action === 'pricing.changed' ? 'changed' : h.action === 'pricing.added' ? 'added' : 'removed'} the {h.metadata.hours}-hour price{h.metadata.plain_pence != null ? ` (£${h.metadata.plain_pence / 100}${h.metadata.led_pence != null ? ` / £${h.metadata.led_pence / 100} with LED` : ''})` : ''}</li>)}</ul>}
      </section>
    </div>
  </>);
}
