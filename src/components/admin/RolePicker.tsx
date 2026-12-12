'use client';
import { useState } from 'react';
const ROLES: [string, string, string][] = [
  ['event_staff', 'Event staff', 'Sees only the events they are assigned to. No prices and no customer contact details.'],
  ['manager', 'Manager', 'Runs enquiries, bookings, customers and the calendar.'],
  ['viewer', 'Schedule viewer', 'Can look at the schedule and cannot change anything.'],
];
/** A role dropdown that explains only the role currently chosen. */
export function RolePicker({ id = 'role', name = 'role', initial = 'event_staff' }: { id?: string; name?: string; initial?: string }) {
  const [v, setV] = useState(initial);
  return (<div className="field"><label htmlFor={id}>What they can do</label>
    <select id={id} name={name} value={v} onChange={(e) => setV(e.target.value)}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
    <p className="role-now" aria-live="polite">{ROLES.find((r) => r[0] === v)?.[2]}</p></div>);
}
