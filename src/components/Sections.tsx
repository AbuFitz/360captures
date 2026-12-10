import { BookButton } from './BookButton';
import { Arrow, IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

export const STEPS = [
  ['Step on', 'Guests step onto the platform, alone or in a group, and strike a pose, dance or grab a prop.'],
  ['We spin', 'A camera arm circles the platform and films a smooth 360° clip in a few seconds.'],
  ['Share it', 'The clip becomes slow-motion video with music and effects, ready to share straight away.'],
] as const;

export function Steps() {
  return <ol className="steps">{STEPS.map(([h, p], i) => <li key={h} className="rv"><span className="num" aria-hidden="true">{i + 1}</span><div><h3>{h}</h3><p>{p}</p></div></li>)}</ol>;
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
  return <dl className="incl">{INCLUDED.map(([h, p]) => <div key={h} className="rv"><dt>{h}</dt><dd>{p}</dd></div>)}</dl>;
}

export const EVENTS = [
  ['Weddings', 'wedding', 'Give every guest a turn on the platform, from the first dance to the last song.'],
  ['Corporate events', 'corporate', 'A talking point for launches, parties and away days.'],
  ['Birthdays', 'other', 'The party piece for milestone birthdays and everything in between.'],
  ['Proms & graduations', 'other', 'Big nights deserve a big clip to remember them by.'],
] as const;

export function EventRows({ detail = false }: { detail?: boolean }) {
  return (
    <ul className="evrows">
      {EVENTS.map(([h, t, p]) => (
        <li key={h} className="rv"><BookButton type={t} className="evrow"><span className="evt">{h}</span>{detail && <span className="evd">{p}</span>}<span className="ev-go" aria-hidden="true"><Arrow /></span></BookButton></li>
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
        <li key={n} className="rv"><a className="evrow" href={href} target="_blank" rel="noopener noreferrer"><span className="evt sm">{icon}{n}</span><span className="evd">{h}</span><span className="ev-go" aria-hidden="true"><Arrow /></span></a></li>
      ))}
    </ul>
  );
}

export function Closing({ title = <>Tell us the date. <em>We&rsquo;ll bring the booth.</em></> }: { title?: React.ReactNode }) {
  return (
    <section className="sec closing"><div className="in">
      <h2 className="d2 rv">{title}</h2>
      <p className="rv">Date, venue and rough guest numbers is all we need to check availability. An enquiry isn&rsquo;t a confirmed booking.</p>
      <div className="acts rv"><BookButton>Check your date</BookButton><a className="btn btn-line" href={`mailto:${SITE.email}`}>{SITE.email}</a></div>
    </div></section>
  );
}

export function PageHead({ kicker, title, lead }: { kicker: string; title: React.ReactNode; lead?: string }) {
  return <section className="ph"><div className="in"><p className="kick">{kicker}</p><h1 className="d1">{title}</h1>{lead && <p className="lead">{lead}</p>}</div></section>;
}
