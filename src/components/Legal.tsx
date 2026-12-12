import { SITE } from '@/lib/site';

export const LEGAL_UPDATED = '12 December 2026';

/** Shared frame for the legal pages (approved by the owner). */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (<>
    <section className="ph"><div className="in"><h1 className="d1">{title}</h1><p className="lead">{intro}</p><p className="fine" style={{ marginTop: 18 }}>Last updated {LEGAL_UPDATED}</p></div></section>
    <section className="sec tight"><div className="in"><div className="prose legal">{children}</div></div></section>
  </>);
}
export const Mail = () => <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
