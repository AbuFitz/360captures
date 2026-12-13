import { Balloon } from './Balloon';
import { ClosingBalloon } from './ClosingBalloon';
import Link from 'next/link';
import { BookButton } from './BookButton';
import { EVENT_PAGES } from '@/lib/events';
import { Arrow, IconFacebook, IconInstagram, IconTikTok } from './Icons';
import { SITE } from '@/lib/site';

export const STEPS = [
  ['Step on', 'Solo, as a couple or with the whole crew: pose, dance or grab a prop.'],
  ['We spin', 'The camera arm glides around the platform and films a smooth 360° clip in seconds.'],
  ['Share it', 'Slow motion, your music and effects, on their phone before they leave the platform.'],
] as const;

/** Long copy on desktop, a shorter line on phones (so the page isn't a wall of text). */
export function Sub({ long, short }: { long: React.ReactNode; short: React.ReactNode }) {
  return <><span className="sub-l">{long}</span><span className="sub-s">{short}</span></>;
}

export function Steps() {
  return <ol className="steps">{STEPS.map(([h, p], i) => <li key={h}><span className="num bal" aria-hidden="true"><Balloon n={String(i + 1)} /></span><div><h3>{h}</h3><p>{p}</p></div></li>)}</ol>;
}

export const INCLUDED = [
  ['LED enclosure', 'A glowing frame around the platform, so every clip looks like a moment before a filter is added.'],
  ['4K slow motion', 'Crisp 360° clips set to the music you choose.'],
  ['Custom filters', 'Overlays and looks made for your event. Names, dates, colours: tell us your idea.'],
  ['Props', 'Something to hold, wear and show off while the arm spins.'],
  ['Wireless set-up', 'No trailing cables, so the booth fits where your party actually is.'],
  ['Instant sharing', 'AirDrop, email, SMS and more. Guests leave with their clip.'],
  ['On-site team', 'We set up, run the booth all event and pack down. You just enjoy it.'],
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

export function Closing({ title = <>Bring the booth to <em>your event.</em></> }: { title?: React.ReactNode }) {
  return (
    <section className="sec closing foil round closing-sculpted"><ClosingBalloon /><div className="in">
      <h2 className="d2">{title}</h2>
      <p><Sub long={<>Send us the date, venue and roughly how many guests, and we&rsquo;ll check availability. Nothing is booked until we confirm.</>} short={<>Date, venue, rough numbers. Nothing is booked until we confirm.</>} /></p>
      <div className="acts"><BookButton>Book now</BookButton><a className="btn btn-line" href={`mailto:${SITE.email}`}>{SITE.email}</a></div>
    </div></section>
  );
}

export type Tone = 'gold' | 'azure' | 'rose' | 'violet';
export function PageHead({ kicker, title, lead, short, tone = 'gold', back }: { kicker: string; title: React.ReactNode; lead?: string; short?: string; tone?: Tone; back?: { href: string; label: string } }) {
  return <section className="ph"><div className="in">{back && <Link className="back" href={back.href}>{back.label}</Link>}<p className="kick">{kicker}</p><h1 className="d1">{title}</h1>{lead && <p className="lead">{short ? <Sub long={lead} short={short} /> : lead}</p>}</div></section>;
}

const EV_LINE: Record<string, string> = { weddings: 'Every guest gets a turn, from the first dance to the last song.', corporate: 'The talking point people queue for, film and share.', birthdays: 'The party piece: props, music and a clip of every group.', 'proms-graduations': 'A big night, in the outfits, under the lights.' };
/** Owner-selected category artwork, distinct from the real event gallery. */
export function EventPanels({ exclude }: { exclude?: string } = {}) {
  return (
    <ul className="evc">
      {EVENT_PAGES.filter((e) => e.slug !== exclude).map((e) => { return (
        <li key={e.slug}><Link href={`/events/${e.slug}`} className="evc-card">
          <img className="evc-image" src={e.cardImage.src}
            srcSet={`${e.cardImage.small} 400w, ${e.cardImage.src} ${e.cardImage.width}w`}
            sizes="(min-width: 1320px) 300px, (min-width: 1000px) 23vw, (min-width: 640px) 46vw, 92vw"
            width={e.cardImage.width} height={e.cardImage.height}
            style={{ objectPosition: e.cardImage.position }}
            alt="" loading="lazy" decoding="async" />
          <span className="evc-copy">
            <span className="evc-t">{e.name}</span>
            <span className="evc-d">{EV_LINE[e.slug] ?? `${e.lead.split('.')[0]}.`}</span>
          </span>
          <span className="evc-go" aria-hidden="true"><Arrow /></span>
        </Link></li>
      ); })}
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
