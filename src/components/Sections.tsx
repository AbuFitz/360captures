import { Balloon } from './Balloon';
import { ClosingBalloon } from './ClosingBalloon';
import Link from 'next/link';
import { BookButton } from './BookButton';
import { EVENT_PAGES } from '@/lib/events';
import { Arrow, IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

export const STEPS = [
  ['Step on', 'Guests step onto the platform, alone or in a group, and strike a pose, dance or grab a prop.'],
  ['We spin', 'A camera arm circles the platform and films a smooth 360° clip in a few seconds.'],
  ['Share it', 'The clip becomes slow-motion video with music and effects, ready to share straight away.'],
] as const;

export function Steps() {
  return <ol className="steps">{STEPS.map(([h, p], i) => <li key={h}><span className="num bal" aria-hidden="true"><Balloon n={String(i + 1)} /></span><div><h3>{h}</h3><p>{p}</p></div></li>)}</ol>;
}

export const INCLUDED = [
  ['LED enclosure', 'A lit enclosure around the platform, so every clip has atmosphere before a filter is applied.'],
  ['4K slow-motion video', 'Sharp 360° clips with the music of your choice laid over them.'],
  ['Custom filters', 'Overlays and looks tailored to your event. Tell us what you have in mind.'],
  ['Props', 'Something to hold, wear and show off with while the arm spins.'],
  ['Wireless set-up', 'No trailing cables, so we can set up where your event actually is.'],
  ['Instant sharing', 'AirDrop, email, SMS and more, so guests leave with their clip.'],
  ['On-site staff', 'Our team set up, run the booth throughout your event and pack down.'],
] as const;

export function Included() {
  return <dl className="incl">{INCLUDED.map(([h, p]) => <div key={h}><dt>{h}</dt><dd>{p}</dd></div>)}</dl>;
}

export function EventRows({ detail = false }: { detail?: boolean }) {
  return (
    <ul className="evrows">
      {EVENT_PAGES.map((e) => (
        <li key={e.slug}><Link href={`/events/${e.slug}`} className="evrow"><span className="evt">{e.name}</span>{detail && <span className="evd">{e.lead}</span>}<span className="ev-go" aria-hidden="true"><Arrow /></span></Link></li>
      ))}
    </ul>
  );
}

export const MOMENTS = [
  { src: '/media/social/celebration-booth.webp', cap: 'Guests on the platform', from: 'Instagram', href: SITE.instagram },
  { src: '/media/social/friends-platform.webp', cap: 'Friends in the spin', from: 'TikTok', href: SITE.tiktok },
  { src: '/media/social/couple-overlay.webp', cap: 'A couple with a custom overlay', from: 'Instagram', href: SITE.instagram },
  { src: '/media/social/booth-room.webp', cap: 'Set up and ready', from: 'Instagram', href: SITE.instagram },
  { src: '/media/social/welcome-sign.webp', cap: 'A first-anniversary party, black and gold', from: 'Instagram', href: SITE.instagram },
  { src: '/media/social/anniversary-dance.webp', cap: 'Dancing under the fairy lights', from: 'Instagram', href: SITE.instagram },
  { src: '/media/social/engagement.webp', cap: 'An engagement celebration', from: 'Instagram', href: SITE.instagram },
  { src: '/media/social/engagement-friends.webp', cap: 'Friends join the spin', from: 'Instagram', href: SITE.instagram },
] as const;

/** Real thumbnails from the client's own Instagram and TikTok; each tile opens the profile. */
export function Moments() {
  return (
    <ul className="moments" aria-label="From our Instagram and TikTok">
      {MOMENTS.map((m) => (
        <li key={m.src}><a href={m.href} target="_blank" rel="noopener noreferrer">
          <img src={m.src} alt={m.cap} width={405} height={720} decoding="async" />
          <span className="m-tag">{m.from}</span><span className="m-cap">{m.cap}</span>
        </a></li>
      ))}
    </ul>
  );
}

export function Follow() {
  const L = [
    [SITE.instagram, 'Instagram', '@360captures_events', <IconInstagram key="i" />],
    [SITE.tiktok, 'TikTok', '@360capturesevents', <IconTikTok key="t" />],
    [SITE.facebook, 'Facebook', '360 Captures & Events', <IconFacebook key="f" />],
  ] as const;
  return (
    <ul className="evrows follow">
      {L.map(([href, n, h, icon]) => (
        <li key={n}><a className="evrow" href={href} target="_blank" rel="noopener noreferrer"><span className="evt sm">{icon}{n}</span><span className="evd">{h}</span><span className="ev-go" aria-hidden="true"><Arrow /></span></a></li>
      ))}
    </ul>
  );
}

export function Closing({ title = <>Tell us the date. <em>We&rsquo;ll bring the booth.</em></> }: { title?: React.ReactNode }) {
  return (
    <section className="sec closing foil round closing-sculpted"><ClosingBalloon /><div className="in">
      <h2 className="d2">{title}</h2>
      <p>Date, venue and rough guest numbers is all we need to check availability. An enquiry isn&rsquo;t a confirmed booking.</p>
      <div className="acts"><BookButton>Check your date</BookButton><a className="btn btn-line" href={`mailto:${SITE.email}`}>{SITE.email}</a></div>
    </div></section>
  );
}

export function PageHead({ kicker, title, lead }: { kicker: string; title: React.ReactNode; lead?: string }) {
  return <section className="ph"><div className="in"><p className="kick">{kicker}</p><h1 className="d1">{title}</h1>{lead && <p className="lead">{lead}</p>}</div></section>;
}

const PANEL: Record<string, string> = { weddings: '/media/social/anniversary-dance.webp', corporate: '/media/booth-enclosure.webp', birthdays: '/media/social/friends-platform.webp', 'proms-graduations': '/media/social/celebration-booth.webp' };
/** Editorial image panels for the event types, using the client's own imagery. */
export function EventPanels() {
  return (
    <ul className="panels">
      {EVENT_PAGES.map((e, i) => (
        <li key={e.slug}><Link href={`/events/${e.slug}`} className="panel">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PANEL[e.slug]} alt="" loading="lazy" decoding="async" />
          <span className="panel-n">{String(i + 1).padStart(2, '0')}</span>
          <span className="panel-t">{e.name}</span>
          <span className="panel-d">{e.lead.split('.')[0]}.</span>
          <span className="ev-go" aria-hidden="true"><Arrow /></span>
        </Link></li>
      ))}
    </ul>
  );
}

/** Section heading: oversized outline index behind a two-line title. */
export function Title({ a, b, center, as: Tag = 'h2' }: { n?: string; bal?: boolean; center?: boolean; a: React.ReactNode; b?: React.ReactNode; as?: 'h1' | 'h2' }) {
  return <header className={center ? 'stitle center' : 'stitle'}><Tag className="stitle-h"><span className="s1">{a}</span>{b && <span className="s2">{b}</span>}</Tag></header>;
}

export function HowList() {
  return <ol className="how-steps">{STEPS.map(([h, p], i) => <li key={h}><span className="how-n" aria-hidden="true"><Balloon n={String(i + 1)} /></span><div><h3>{h}</h3><p>{p}</p></div></li>)}</ol>;
}
