import { SITE } from './site';

/** Plain, table-based HTML that survives Outlook, Gmail and Apple Mail. All styles inline; no web fonts, no scripts. */
const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const INK = '#171512', GOLD = '#B8913A', MUTED = '#77716a', LINE = '#ece8df';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

export type Row = [label: string, value: string | string[]];
export type Mail = {
  preheader: string;
  title: string;                // main heading
  intro?: string[];             // paragraphs under the heading
  rows?: Row[];                 // summary table (value arrays become lines)
  quote?: { label: string; text: string };
  notice?: string;              // soft highlighted note
  steps?: { title: string; steps: string[] };
  button?: { label: string; url: string };
  outro?: string[];
  text: string;                 // plain-text alternative
};

export const siteBase = () => (process.env.SITE_URL ?? '').replace(/\/$/, '');

function summary(rows: Row[]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0 6px">${rows.filter(([, v]) => (Array.isArray(v) ? v.length : v)).map(([k, v]) => `
    <tr><td valign="top" width="32%" style="padding:9px 14px 9px 0;font:13px/1.5 ${FONT};color:${MUTED}">${esc(k)}</td>
    <td valign="top" style="padding:9px 0;font:15px/1.55 ${FONT};color:${INK}">${(Array.isArray(v) ? v : [v]).map(esc).join('<br>')}</td></tr>`).join('')}</table>`;
}

/** Frameless: white edge to edge, a slim brand bar, big plain type. No cards, boxes or rounded corners. */
export function renderHtml(m: Mail): string {
  const base = siteBase();
  const img = (f: string, w: number, h: number, alt: string) => base ? `<img src="${base}/email/${f}" width="${w}" height="${h}" alt="${esc(alt)}" style="display:block;border:0;outline:none;height:${h}px;width:${w}px">` : esc(alt);
  const social = [[SITE.instagram, 'instagram', 'Instagram'], [SITE.tiktok, 'tiktok', 'TikTok'], [SITE.facebook, 'facebook', 'Facebook']] as const;
  const p = (t: string) => `<p style="margin:0 0 16px;font:17px/1.6 ${FONT};color:${INK}">${esc(t)}</p>`;
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(m.title)}</title></head>
<body style="margin:0;padding:0;background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(m.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0a08"><tr><td align="center" style="padding:0 24px">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px"><tr><td align="left" style="padding:14px 0">${base ? `<a href="${base}" style="text-decoration:none">${img('logo.png', 68, 50, SITE.name)}</a>` : `<span style="font:700 16px ${FONT};color:#ffffff">${esc(SITE.name)}</span>`}</td></tr></table>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:0 24px">
 <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px"><tr><td style="padding:44px 0 36px">
   <h1 style="margin:0 0 22px;font:700 30px/1.2 ${FONT};color:${INK};letter-spacing:-.02em">${esc(m.title)}</h1>
   ${(m.intro ?? []).map(p).join('')}
   ${m.rows ? summary(m.rows) : ''}
   ${m.quote ? `<p style="margin:26px 0 0;font:13px ${FONT};color:${MUTED}">${esc(m.quote.label)}</p><p style="margin:6px 0 0;padding-left:14px;border-left:2px solid ${GOLD};font:16px/1.6 ${FONT};color:${INK};white-space:pre-wrap">${esc(m.quote.text)}</p>` : ''}
   ${m.notice ? `<p style="margin:28px 0 0;font:15px/1.6 ${FONT};color:${INK}"><strong style="color:${GOLD}">Please note.</strong> ${esc(m.notice)}</p>` : ''}
   ${m.steps ? `<h2 style="margin:36px 0 8px;font:700 18px ${FONT};color:${INK}">${esc(m.steps.title)}</h2><table role="presentation" cellpadding="0" cellspacing="0" width="100%">${m.steps.steps.map((s, i) => `<tr><td valign="top" width="28" style="padding:6px 0;font:700 15px ${FONT};color:${GOLD}">${i + 1}</td><td style="padding:6px 0;font:16px/1.55 ${FONT};color:${INK}">${esc(s)}</td></tr>`).join('')}</table>` : ''}
   ${m.button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:32px 0 0"><tr><td style="background:${INK};border-radius:8px"><a href="${esc(m.button.url)}" style="display:inline-block;padding:14px 26px;font:600 15px ${FONT};color:#ffffff;text-decoration:none">${esc(m.button.label)}</a></td></tr></table>` : ''}
   ${(m.outro ?? []).length ? `<div style="margin-top:32px">${(m.outro ?? []).map((t) => `<p style="margin:0 0 10px;font:15px/1.6 ${FONT};color:${MUTED}">${esc(t)}</p>`).join('')}</div>` : ''}
 </td></tr>
 <tr><td style="border-top:1px solid ${LINE};padding:24px 0 40px">
   ${base ? `<table role="presentation" cellpadding="0" cellspacing="0"><tr>${social.map(([u, f, n]) => `<td style="padding:0 16px 0 0"><a href="${esc(u)}" style="text-decoration:none">${img(`${f}.png`, 24, 24, n)}</a></td>`).join('')}</tr></table>` : `<div style="font:14px ${FONT}">${social.map(([u, , n]) => `<a href="${esc(u)}" style="color:${INK};margin-right:16px">${n}</a>`).join('')}</div>`}
   <p style="margin:16px 0 2px;font:14px/1.5 ${FONT};color:${INK}"><a href="mailto:${SITE.email}" style="color:${INK};text-decoration:none">${SITE.email}</a></p>
   <p style="margin:0;font:13px/1.5 ${FONT};color:${MUTED}">${esc(SITE.name)}, Hertfordshire</p>
 </td></tr></table>
</td></tr></table></body></html>`;
}
