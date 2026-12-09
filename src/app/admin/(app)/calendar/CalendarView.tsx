'use client';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export type CalItem = { id: string; title: string; start: string; end: string; kind: string; url?: string; crew: string };

export function CalendarView({ items }: { items: CalItem[] }) {
  const router = useRouter();
  const cal = useRef<FullCalendar>(null);
  const [showTentative, setTentative] = useState(true); const [showLeave, setLeave] = useState(true); const [showBuf, setBuf] = useState(true); const [crew, setCrew] = useState('');
  const people = useMemo(() => [...new Set(items.flatMap((i) => i.crew.split(', ')).filter(Boolean))].sort(), [items]);
  const events = items.filter((i) => (showTentative || i.kind !== 'tentative') && (showLeave || i.kind !== 'leave') && (showBuf || i.kind !== 'buffer') && (!crew || i.crew.includes(crew) || ['block', 'buffer'].includes(i.kind)))
    .map((i) => ({ id: i.id, title: i.title, start: i.start, end: i.end, url: i.url, display: i.kind === 'buffer' ? 'background' : 'auto', classNames: [`ev-${i.kind === 'leave' ? 'block' : i.kind}`] }));
  const narrow = typeof window !== 'undefined' && window.innerWidth < 700;
  return (
    <div className="ad-card">
      <div className="legend" aria-label="Legend"><span className="l-conf">● Confirmed</span><span className="l-tent">◌ Tentative hold</span><span className="l-block">⛔ Blocked / leave</span><span className="l-done">✓ Completed</span></div>
      <div className="row" style={{ marginBottom: 10 }}>
        <label className="check"><input type="checkbox" checked={showTentative} onChange={(e) => setTentative(e.target.checked)} />Tentative</label>
        <label className="check"><input type="checkbox" checked={showLeave} onChange={(e) => setLeave(e.target.checked)} />Crew leave</label>
        <label className="check"><input type="checkbox" checked={showBuf} onChange={(e) => setBuf(e.target.checked)} />Buffers</label>
        <div className="field" style={{ minWidth: 160 }}><label htmlFor="crew-f" className="sr">Crew</label><select id="crew-f" value={crew} onChange={(e) => setCrew(e.target.value)}><option value="">All crew</option>{people.map((p) => <option key={p}>{p}</option>)}</select></div>
        <label className="field" style={{ minWidth: 150 }}><span className="sr">Jump to date</span><input type="date" aria-label="Jump to date" onChange={(e) => e.target.value && cal.current?.getApi().gotoDate(e.target.value)} /></label>
      </div>
      <div className="fc">
        <FullCalendar ref={cal}
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]} timeZone="Europe/London" locale="en-gb" firstDay={1}
          initialView={narrow ? 'listMonth' : 'dayGridMonth'} height="auto" nowIndicator events={events} eventOrder="start"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,listMonth' }}
          buttonText={{ today: 'Today', month: 'Month', week: 'Week', list: 'Agenda' }}
          dateClick={(a) => router.push(`/admin/bookings/new?date=${a.dateStr.slice(0, 10)}`)}
          eventClick={(a) => { a.jsEvent.preventDefault(); if (a.event.url) router.push(a.event.url); }}
          noEventsText="Nothing scheduled in this period"
        />
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>Click a day to add a booking; click an event to open it. Rescheduling is done from the booking so conflicts are checked before anything changes. Showing the last 120 days onward.</p>
    </div>
  );
}
