'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CalendarDays, ClipboardList, Inbox, LayoutDashboard, Menu, PoundSterling, Settings2, Users, UsersRound, X } from 'lucide-react';

const ITEMS = [
  { href: '/admin', label: 'Overview', Icon: LayoutDashboard },
  { href: '/admin/enquiries', label: 'Enquiries', Icon: Inbox },
  { href: '/admin/calendar', label: 'Calendar', Icon: CalendarDays },
  { href: '/admin/bookings', label: 'Bookings', Icon: ClipboardList },
  { href: '/admin/customers', label: 'Customers', Icon: Users },
  { href: '/admin/pricing', label: 'Pricing', Icon: PoundSterling },
  { href: '/admin/team', label: 'Team', Icon: UsersRound },
  { href: '/admin/settings', label: 'Settings', Icon: Settings2 },
] as const;
const TABS = ['/admin', '/admin/enquiries', '/admin/calendar', '/admin/bookings'];

export function AdminNav({ newCount, children, profile }: { newCount: number; children?: React.ReactNode; profile?: React.ReactNode }) {
  const p = usePathname();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [p]);
  useEffect(() => {
    if (!more) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMore(false);
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [more]);
  const on = (h: string) => (h === '/admin' ? p === h : p === h || p.startsWith(h + '/'));
  const restActive = !TABS.some(on) ;
  return (<>
    <nav aria-label="Management" className="pt-rail-nav">
      {ITEMS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined}>
          <span className="ni"><Icon size={17} strokeWidth={on(href) ? 2.2 : 1.8} aria-hidden="true" />{href === '/admin/enquiries' && newCount > 0 && <i className="nb" aria-label={`${newCount} new`}>{newCount > 9 ? '9+' : newCount}</i>}</span><span className="nl">{label}</span>
          </Link>
      ))}
    </nav>
    <nav aria-label="Main" className="pt-tabs">
      {ITEMS.filter((i) => TABS.includes(i.href)).map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined}>
          <span className="ti"><Icon size={21} strokeWidth={on(href) ? 2.2 : 1.7} aria-hidden="true" />{href === '/admin/enquiries' && newCount > 0 && <i className="dot" aria-label={`${newCount} new`}>{newCount}</i>}</span>{label}
        </Link>
      ))}
      <button type="button" aria-expanded={more} aria-controls="pt-more" aria-current={restActive ? 'page' : undefined} onClick={() => setMore((v) => !v)}><span className="ti">{more ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}</span>More</button>
    </nav>
    {more && <>
      <button type="button" className="pt-scrim" aria-label="Close menu" onClick={() => setMore(false)} />
      <div id="pt-more" className="pt-more" role="dialog" aria-label="More">
        {profile}
        {ITEMS.filter((i) => !TABS.includes(i.href)).map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined}><Icon size={20} aria-hidden="true" />{label}</Link>)}
        <div className="more-out">{children}</div>
      </div>
    </>}
  </>);
}
