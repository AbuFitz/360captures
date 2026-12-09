import type { Metadata } from 'next';
import Link from 'next/link';
import { Media } from '@/components/Media';
import { CtaBand } from '@/components/CtaBand';
import { Arrow, Icon4K, IconFilter, IconLED, IconProps } from '@/components/Icons';
export const metadata: Metadata = { title: 'The 360 photo booth experience', description: 'A 360 photo booth with LED enclosure, 4K visuals, custom filter options and props, available for weddings and corporate events across the UK.' };
export default function Experience() {
  return (<>
    <div className="s-page"><div className="wrap"><h1>The 360 <span className="gold">photo booth</span></h1><p className="lede" style={{ maxWidth: 640 }}>Step onto the platform, strike a pose and capture the moment from every angle. Our 360 booth brings together 4K visuals, an LED enclosure, custom filter options and props.</p></div></div>
    <section className="s-sec"><div className="wrap" style={{ display: 'grid', gap: 56 }}>
      <Media slot="enclosure" ratio="16 / 9" className="photo" priority sizes="100vw" />
      <div className="s-exp"><div style={{ display: 'grid', gap: 16 }}><h2 className="s-h2">What you get</h2><p className="muted">We&rsquo;ll confirm exactly what&rsquo;s included in your package when we talk through your event.</p></div>
        <ul className="s-feats"><li><Icon4K /><div><h3>4K visuals</h3><p>Capture the action in crisp detail.</p></div></li><li><IconLED /><div><h3>LED enclosure</h3><p>Bring a little extra atmosphere to the setup.</p></div></li><li><IconFilter /><div><h3>Custom filters</h3><p>Ask us about options to suit your event.</p></div></li><li><IconProps /><div><h3>Props</h3><p>Give guests something fun to pose with.</p></div></li></ul></div>
      <div className="s-two" style={{ gap: 14 }}><Media slot="platform" ratio="4 / 5" className="photo" sizes="(min-width: 900px) 40vw, 100vw" /><Media slot="detail" ratio="4 / 5" className="photo" sizes="(min-width: 900px) 50vw, 100vw" /></div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'center' }}><p className="lede" style={{ margin: 0 }}>Want to know whether it suits your venue or event?</p><Link href="/book" className="btn btn-gold">Ask us <Arrow /></Link></div>
    </div></section>
    <CtaBand />
  </>);
}
