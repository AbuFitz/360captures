import { SITE } from '@/lib/site';

export const LEGAL_UPDATED = '12 December 2026';
const approved = process.env.LEGAL_APPROVED === 'yes';

/** Shared frame for the legal pages. The review banner stays until LEGAL_APPROVED=yes is set after the owner has read and signed off the text. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (<>
    {!approved && <div className="draft-banner" role="note"><div className="in">DRAFT for the owner to review. Check every section is accurate for the business before this goes live.</div></div>}
    <section className="ph"><div className="in"><h1 className="d1">{title}</h1><p className="lead">{intro}</p><p className="fine" style={{ marginTop: 18 }}>Last updated {LEGAL_UPDATED}</p></div></section>
    <section className="sec tight"><div className="in"><div className="prose legal">{children}</div></div></section>
  </>);
}
export const Mail = () => <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
