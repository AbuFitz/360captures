'use client';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import type { DatesSetArg, EventClickArg, EventContentArg } from '@fullcalendar/core';
import type { EventHoveringArg } from '@fullcalendar/core';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ban, CalendarPlus, CheckCheck, ChevronLeft, ChevronRight, CircleOff, Clock, ExternalLink, Flag, ListFilter, MapPin, Navigation, Phone, Plus, Truck, UserX, Users, X } from 'lucide-react';
import { createBlock, releaseBlock } from '../../actions';

export type CalItem = {
  id: string; kind: string; title: string; start: string; end: string; crew: string;
  ref?: string; href?: string; phone?: string; venue?: string; postcode?: string; eventType?: string; guests?: number | null;
  reservedFrom?: string; reservedUntil?: string; note?: string; person?: string; refId?: string;
};
type View = 'dayGridMonth' | 'timeGridWeek' | 'listMonth';
type Pop = { kind: 'event'; item: CalItem; x: number; y: number } | { kind: 'day'; date: string; x: number; y: number } | { kind: 'filters' } | null;

const TZ = 'Europe/London';
const TYPE: Record<string, string> = { wedding: 'Wedding', corporate: 'Corporate event', private: 'Birthday or private party', other: 'Other event' };
const STATUS: Record<string, { label: string; Icon: typeof Clock; hint: string }> = {
  confirmed: { label: 'Confirmed', Icon: CheckCheck, hint: 'Locked in' },
  tentative: { label: 'On hold', Icon: Clock, hint: 'Held for the customer, not confirmed yet' },
  completed: { label: 'Done', Icon: Flag, hint: 'The event has happened' },
  block: { label: 'Booth unavailable', Icon: Ban, hint: 'Nobody can book the booth' },
  leave: { label: 'Time off', Icon: UserX, hint: 'A crew member is away' },
};
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o }).format(new Date(iso));
const dayLong = (iso: string) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' });
const hm = (iso: string) => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '').toLowerCase();
const span = (a: string, b: string) => (dayLong(a) === dayLong(b) ? `${dayLong(a)}, ${hm(a)} – ${hm(b)}` : `${dayLong(a)} ${hm(a)} – ${dayLong(b)} ${hm(b)}`);
const ymd = (iso: string) => fmt(iso, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-');

export function CalendarView({ items, resourceId }: { items: CalItem[]; resourceId: string }) {
  const cal = useRef<FullCalendar>(null);
  const [narrow, setNarrow] = useState(false);
  const [view, setView] = useState<View>('listMonth');
  const [title, setTitle] = useState('');
  const [showHold, setHold] = useState(true); const [showLeave, setLeave] = useState(true); const [showBuf, setBuf] = useState(true); const [who, setWho] = useState('');
  const [pop, setPop] = useState<Pop>(null);
  const [hover, setHover] = useState<{ item: CalItem; x: number; y: number } | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 719px)'); const on = () => setNarrow(mq.matches); on();
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, []);
  // Phones open on the agenda; desktop on the month grid. Only set once, so a chosen view is never overridden.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; cal.current?.getApi().changeView(window.innerWidth < 720 ? 'listMonth' : 'dayGridMonth'); } }, []);

  const people = useMemo(() => [...new Set(items.flatMap((i) => i.crew.split(', ')).filter(Boolean))].sort(), [items]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const shown = useMemo(() => items.filter((i) => (showHold || i.kind !== 'tentative') && (showLeave || i.kind !== 'leave') && (showBuf || i.kind !== 'buffer') && (!who || i.crew.includes(who) || ['block', 'buffer'].includes(i.kind))), [items, showHold, showLeave, showBuf, who]);
  const events = useMemo(() => shown.map((i) => ({ id: i.id, title: i.title, start: i.start, end: i.end, display: i.kind === 'buffer' ? 'background' : 'auto', classNames: [`ev-${i.kind}`] })), [shown]);
  const activeFilters = (showHold ? 0 : 1) + (showLeave ? 0 : 1) + (showBuf ? 0 : 1) + (who ? 1 : 0);

  const api = () => cal.current!.getApi();
  const close = useCallback(() => { setPop(null); setHover(null); opener.current?.focus?.(); }, []);
  useEffect(() => { if (!pop) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [pop, close]);

  const dayItems = (date: string) => items.filter((i) => i.kind !== 'buffer' && ymd(i.start) <= date && date <= ymd(i.end) && shown.includes(i));

  const content = (a: EventContentArg) => {
    const it = byId.get(a.event.id); if (!it || it.kind === 'buffer') return undefined;
    const S = STATUS[it.kind]; const timed = a.view.type !== 'listMonth';
    const dot = narrow && a.view.type === 'dayGridMonth';
    if (dot) return <span className="ev-dot" aria-label={`${it.title}, ${S?.label}`} />;
    return (<span className="ev-in">{S && <S.Icon size={12} strokeWidth={2.4} aria-hidden="true" className="ev-ic" />}{timed && it.kind !== 'block' && <span className="ev-time">{hm(it.start)}</span>}<span className="ev-name">{it.title}</span></span>);
  };
  const onEvent = (a: EventClickArg) => {
    a.jsEvent.preventDefault(); const it = byId.get(a.event.id); if (!it) return;
    opener.current = a.el as HTMLElement; const r = a.el.getBoundingClientRect(); setHover(null);
    setPop({ kind: 'event', item: it, x: r.left + r.width / 2, y: r.bottom });
  };
  const onHoverIn = (a: EventHoveringArg) => {
    if (!window.matchMedia('(hover: hover)').matches) return; const it = byId.get(a.event.id); if (!it) return;
    const r = a.el.getBoundingClientRect(); setHover({ item: it, x: r.left + r.width / 2, y: r.bottom });
  };
  const onDate = (a: { dateStr: string; jsEvent: MouseEvent; dayEl: HTMLElement }) => {
    opener.current = a.dayEl; setHover(null);
    const r = a.dayEl.getBoundingClientRect(); setPop({ kind: 'day', date: a.dateStr.slice(0, 10), x: r.left + r.width / 2, y: r.bottom });
  };
  const onDates = (a: DatesSetArg) => { setTitle(a.view.title); setView(a.view.type as View); };

  return (
    <section className="cal" aria-label="Calendar">
      <div className="cal-bar">
        <div className="cal-nav">
          <button type="button" className="icon-btn" aria-label="Previous" onClick={() => api().prev()}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" aria-label="Next" onClick={() => api().next()}><ChevronRight size={20} aria-hidden="true" /></button>
          <button type="button" className="btn btn-ghost cal-today" onClick={() => api().today()}>Today</button>
        </div>
        <h2 className="cal-title" aria-live="polite">{title}</h2>
        <div className="cal-tools">
          <div className="seg" role="group" aria-label="Calendar view">
            {([['dayGridMonth', 'Month'], ['timeGridWeek', 'Week'], ['listMonth', 'List']] as const).map(([v, l]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => api().changeView(v)}>{l}</button>)}
          </div>
          <button type="button" className="btn btn-ghost cal-show" aria-haspopup="dialog" onClick={(e) => { opener.current = e.currentTarget; setPop({ kind: 'filters' }); }}><ListFilter size={16} aria-hidden="true" />Show{activeFilters > 0 && <b className="cal-n">{activeFilters}</b>}</button>
          <Link className="btn btn-primary cal-add" href="/admin/bookings/new"><Plus size={16} aria-hidden="true" />Add booking</Link>
        </div>
      </div>
      <ul className="cal-key" aria-label="Key">
        <li><i className="k k-conf" />Confirmed</li><li><i className="k k-hold" />On hold</li><li><i className="k k-done" />Done</li><li><i className="k k-block" />Unavailable / time off</li><li><i className="k k-buf" />Setup &amp; travel</li>
      </ul>
      <div className="fc cal-grid">
        <FullCalendar ref={cal}
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]} timeZone={TZ} locale="en-gb" firstDay={1}
          initialView="listMonth" headerToolbar={false} height="auto" nowIndicator events={events} eventOrder="start" dayMaxEvents={3} moreLinkClick="day"
          allDaySlot={false} slotMinTime="07:00:00" slotMaxTime="24:00:00" slotDuration="00:30:00" expandRows={false} slotEventOverlap={false}
          eventContent={content} eventClick={onEvent} dateClick={onDate} datesSet={onDates} eventMouseEnter={onHoverIn} eventMouseLeave={() => setHover(null)}
          navLinks={false} eventDisplay="block" noEventsContent="Nothing booked in this period"
          eventDidMount={(a) => { if (a.event.display !== 'background') { a.el.setAttribute('role', 'button'); a.el.setAttribute('tabindex', '0'); const it = byId.get(a.event.id); if (it) a.el.setAttribute('aria-label', `${it.title}, ${STATUS[it.kind]?.label ?? ''}, ${span(it.start, it.end)}. Press to see details.`); a.el.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); (a.el as HTMLElement).click(); } }); } }}
        />
      </div>
      <p className="muted small cal-help">Tap a booking to see its details. Tap an empty day to add a booking or block the booth. Moving a booking is done inside the booking, so clashes are checked first.</p>

      {hover && !pop && <Hover {...hover} />}
      {pop && <Overlay pop={pop} close={close}>
        {pop.kind === 'event' && <EventCard item={pop.item} close={close} />}
        {pop.kind === 'day' && <DayCard date={pop.date} list={dayItems(pop.date)} resourceId={resourceId} close={close} open={(it, el) => { opener.current = el; setPop({ kind: 'event', item: it, x: pop.x, y: pop.y }); }} />}
        {pop.kind === 'filters' && <FilterCard hold={[showHold, setHold]} leave={[showLeave, setLeave]} buf={[showBuf, setBuf]} who={[who, setWho]} people={people} goTo={(d) => { api().gotoDate(d); close(); }} close={close} />}
      </Overlay>}
    </section>
  );
}

/** Popover on desktop (anchored to what was clicked), bottom sheet on phones. Esc, outside tap and the X all close it. */
function Overlay({ pop, close, children }: { pop: NonNullable<Pop>; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null); const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const sheet = typeof window !== 'undefined' && window.innerWidth < 720;
  useEffect(() => {
    ref.current?.focus();
    if (sheet || pop.kind === 'filters') { if (pop.kind === 'filters' && !sheet) { const b = document.querySelector('.cal-show')?.getBoundingClientRect(); if (b) setPos({ left: Math.max(12, Math.min(window.innerWidth - 332, b.right - 320)), top: b.bottom + 8 }); } return; }
    const w = 340, h = ref.current?.offsetHeight ?? 320; const p = pop as { x: number; y: number };
    let left = Math.max(12, Math.min(window.innerWidth - w - 12, p.x - w / 2)); let top = p.y + 8; if (top + h > window.innerHeight - 12) top = Math.max(12, p.y - h - 40);
    setPos({ left, top });
  }, [pop, sheet]);
  return (<>
    <button type="button" className="pop-scrim" aria-label="Close" tabIndex={-1} onClick={close} />
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={pop.kind === 'event' ? 'Event details' : pop.kind === 'day' ? 'Day' : 'What to show'} className={sheet ? 'pop sheet' : 'pop'} style={!sheet && pos ? { left: pos.left, top: pos.top } : undefined}>
      <button type="button" className="pop-x" aria-label="Close" onClick={close}><X size={18} aria-hidden="true" /></button>
      {children}
    </div>
  </>);
}

function Hover({ item, x, y }: { item: CalItem; x: number; y: number }) {
  const S = STATUS[item.kind]; if (!S || item.kind === 'buffer') return null;
  const left = Math.max(10, Math.min(window.innerWidth - 270, x - 130));
  return (<div className="tip" style={{ left, top: y + 8 }} role="tooltip"><b>{item.title}</b><span>{S.label} · {span(item.start, item.end)}</span>{item.venue && <span>{item.venue}</span>}{item.crew && <span>Crew: {item.crew}</span>}</div>);
}

function EventCard({ item, close }: { item: CalItem; close: () => void }) {
  const S = STATUS[item.kind]; const isBooking = ['confirmed', 'tentative', 'completed'].includes(item.kind);
  return (<div className="pc">
    <div className={`pc-head tone-${item.kind}`}>{S && <span className="pc-badge"><S.Icon size={14} aria-hidden="true" />{S.label}</span>}</div>
    <h3 className="pc-title">{item.title}{item.ref && <span className="pc-ref">{item.ref}</span>}</h3>
    <p className="pc-sub">{S?.hint}</p>
    <ul className="pc-list">
      <li><Clock size={16} aria-hidden="true" /><span>{span(item.start, item.end)}</span></li>
      {isBooking && item.reservedFrom && <li><Truck size={16} aria-hidden="true" /><span>Booth reserved {hm(item.reservedFrom)} – {hm(item.reservedUntil!)} <span className="muted">(setup &amp; travel)</span></span></li>}
      {item.venue && <li><MapPin size={16} aria-hidden="true" /><span>{item.venue}{item.postcode ? `, ${item.postcode}` : ''}</span></li>}
      {isBooking && <li><Users size={16} aria-hidden="true" /><span>{TYPE[item.eventType ?? ''] ?? 'Event'}{item.guests ? ` · ${item.guests} guests` : ''}</span></li>}
      {isBooking && <li><CircleOff size={16} aria-hidden="true" /><span>{item.crew ? <>Crew: {item.crew}</> : <span className="warn-t">No crew assigned yet</span>}</span></li>}
      {item.kind === 'leave' && <li><Users size={16} aria-hidden="true" /><span>{item.person} cannot be assigned during this time.</span></li>}
      {item.kind === 'block' && item.note && <li><Ban size={16} aria-hidden="true" /><span>{item.note}</span></li>}
    </ul>
    <div className="pc-actions">
      {isBooking && item.href && <Link className="btn btn-primary" href={item.href}><ExternalLink size={16} aria-hidden="true" />Open booking</Link>}
      {isBooking && item.phone && <a className="btn btn-ghost" href={`tel:${item.phone.replace(/\s/g, '')}`}><Phone size={16} aria-hidden="true" />Call</a>}
      {isBooking && item.venue && <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([item.venue, item.postcode].filter(Boolean).join(' '))}`}><Navigation size={16} aria-hidden="true" />Directions</a>}
      {item.kind === 'block' && item.refId && <form action={releaseBlock}><input type="hidden" name="id" value={item.refId} /><input type="hidden" name="back" value="/admin/calendar" /><button className="btn btn-ghost" type="submit">Make the booth available again</button></form>}
      {item.kind === 'leave' && <Link className="btn btn-ghost" href="/admin/team" onClick={close}>Open team</Link>}
    </div>
  </div>);
}

function DayCard({ date, list, resourceId, close, open }: { date: string; list: CalItem[]; resourceId: string; close: () => void; open: (it: CalItem, el: HTMLElement) => void }) {
  const [blocking, setBlocking] = useState(false);
  const label = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  return (<div className="pc">
    <h3 className="pc-title">{label}</h3>
    <p className="pc-sub">{list.length === 0 ? 'Nothing booked — the booth is free.' : `${list.length} item${list.length > 1 ? 's' : ''} on this day`}</p>
    {list.length > 0 && <ul className="day-list">{list.map((i) => { const S = STATUS[i.kind]; return <li key={i.id}><button type="button" onClick={(e) => open(i, e.currentTarget)}>{S && <span className={`dl-ic tone-${i.kind}`}><S.Icon size={14} aria-hidden="true" /></span>}<span className="dl-b"><b>{i.title}</b><span>{S?.label} · {hm(i.start)} – {hm(i.end)}</span></span><ChevronRight size={16} aria-hidden="true" /></button></li>; })}</ul>}
    {!blocking ? <div className="pc-actions">
      <Link className="btn btn-primary" href={`/admin/bookings/new?date=${date}`} onClick={close}><CalendarPlus size={16} aria-hidden="true" />Add booking on this day</Link>
      {resourceId && <button type="button" className="btn btn-ghost" onClick={() => setBlocking(true)}><Ban size={16} aria-hidden="true" />Block the booth</button>}
    </div> : <form action={createBlock} className="form pc-form">
      <input type="hidden" name="back" value="/admin/calendar" /><input type="hidden" name="resource_id" value={resourceId} /><input type="hidden" name="start" value={`${date}T00:00`} /><input type="hidden" name="end" value={`${date}T23:59`} />
      <p className="muted small">The booth cannot be booked for this whole day. Existing bookings are not touched.</p>
      <div className="field"><label htmlFor="bk-kind">Why?</label><select id="bk-kind" name="kind" defaultValue="unavailable"><option value="unavailable">Not available</option><option value="maintenance">Maintenance or repair</option></select></div>
      <div className="field"><label htmlFor="bk-note">Note (only you can see it)</label><input id="bk-note" name="note" type="text" /></div>
      <div className="pc-actions"><button className="btn btn-primary" type="submit">Block this day</button><button type="button" className="btn btn-ghost" onClick={() => setBlocking(false)}>Back</button></div>
    </form>}
  </div>);
}

function FilterCard({ hold, leave, buf, who, people, goTo, close }: { hold: [boolean, (v: boolean) => void]; leave: [boolean, (v: boolean) => void]; buf: [boolean, (v: boolean) => void]; who: [string, (v: string) => void]; people: string[]; goTo: (d: string) => void; close: () => void }) {
  return (<div className="pc">
    <h3 className="pc-title">What to show</h3>
    <div className="form">
      <label className="check"><input type="checkbox" checked={hold[0]} onChange={(e) => hold[1](e.target.checked)} /><span>Dates on hold<small>Held for a customer, not confirmed yet</small></span></label>
      <label className="check"><input type="checkbox" checked={leave[0]} onChange={(e) => leave[1](e.target.checked)} /><span>Crew time off<small>Days someone is away</small></span></label>
      <label className="check"><input type="checkbox" checked={buf[0]} onChange={(e) => buf[1](e.target.checked)} /><span>Setup &amp; travel time<small>Shaded time around each booking</small></span></label>
      <div className="field"><label htmlFor="who">Only show events for</label><select id="who" value={who[0]} onChange={(e) => who[1](e.target.value)}><option value="">Everyone</option>{people.map((p) => <option key={p}>{p}</option>)}</select></div>
      <div className="field"><label htmlFor="goto">Go to a date</label><input id="goto" type="date" onChange={(e) => e.target.value && goTo(e.target.value)} /></div>
    </div>
    <div className="pc-actions"><button type="button" className="btn btn-primary" onClick={close}>Done</button></div>
  </div>);
}
