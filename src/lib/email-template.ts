import { SITE } from './site';

/** Plain, table-based HTML that survives Outlook, Gmail and Apple Mail. All styles inline; no web fonts, no scripts. */
const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const INK = '#171512', GOLD = '#C8A65D', PAPER = '#F4F1EA', MUTED = '#6b655b', LINE = '#e6e0d3';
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
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${LINE};margin:8px 0 4px">${rows.filter(([, v]) => (Array.isArray(v) ? v.length : v)).map(([k, v]) => `
    <tr><td valign="top" width="34%" style="padding:12px 12px 12px 0;border-bottom:1px solid ${LINE};font:13px/1.4 ${FONT};color:${MUTED}">${esc(k)}</td>
    <td valign="top" style="padding:12px 0;border-bottom:1px solid ${LINE};font:15px/1.5 ${FONT};color:${INK}">${(Array.isArray(v) ? v : [v]).map(esc).join('<br>')}</td></tr>`).join('')}</table>`;
}

export function renderHtml(m: Mail): string {
  const base = siteBase();
  const img = (f: string, w: number, h: number, alt: string) => base ? `<img src="${base}/email/${f}" width="${w}" height="${h}" alt="${esc(alt)}" style="display:block;border:0;outline:none;height:${h}px;width:${w}px">` : esc(alt);
  const social = [[SITE.instagram, 'instagram', 'Instagram'], [SITE.tiktok, 'tiktok', 'TikTok'], [SITE.facebook, 'facebook', 'Facebook']] as const;
  const p = (t: string) => `<p style="margin:0 0 16px;font:16px/1.6 ${FONT};color:${INK}">${esc(t)}</p>`;
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(m.title)}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(m.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:24px 12px">
 <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
  <tr><td align="center" style="background:#0b0a08;border-radius:14px 14px 0 0;padding:26px 24px 22px;border-bottom:2px solid ${GOLD}">${base ? `<a href="${base}" style="text-decoration:none">${img('logo.png', 130, 97, SITE.name)}</a>` : `<span style="font:700 18px ${FONT};color:${GOLD}">${esc(SITE.name)}</span>`}</td></tr>
  <tr><td style="background:#ffffff;padding:36px 36px 30px">
   <h1 style="margin:0 0 20px;font:700 26px/1.25 ${FONT};color:${INK};letter-spacing:-.01em">${esc(m.title)}</h1>
   ${(m.intro ?? []).map(p).join('')}
   ${m.rows ? summary(m.rows) : ''}
   ${m.quote ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 4px"><tr><td style="border-left:3px solid ${GOLD};padding:4px 0 4px 16px"><div style="font:12px ${FONT};color:${MUTED};text-transform:none;margin-bottom:4px">${esc(m.quote.label)}</div><div style="font:15px/1.6 ${FONT};color:${INK};white-space:pre-wrap">${esc(m.quote.text)}</div></td></tr></table>` : ''}
   ${m.notice ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td style="background:#faf6ea;border:1px solid #ecdfba;border-radius:10px;padding:14px 16px;font:14px/1.55 ${FONT};color:${INK}">${esc(m.notice)}</td></tr></table>` : ''}
   ${m.steps ? `<h2 style="margin:28px 0 10px;font:700 16px ${FONT};color:${INK}">${esc(m.steps.title)}</h2><table role="presentation" cellpadding="0" cellspacing="0" width="100%">${m.steps.steps.map((s, i) => `<tr><td valign="top" width="30" style="padding:5px 0;font:700 14px ${FONT};color:${GOLD}">${i + 1}.</td><td style="padding:5px 0;font:15px/1.55 ${FONT};color:${INK}">${esc(s)}</td></tr>`).join('')}</table>` : ''}
   ${m.button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 6px"><tr><td style="background:${INK};border-radius:999px"><a href="${esc(m.button.url)}" style="display:inline-block;padding:14px 26px;font:600 15px ${FONT};color:#ffffff;text-decoration:none">${esc(m.button.label)}</a></td></tr></table>` : ''}
   ${(m.outro ?? []).length ? `<div style="margin-top:26px">${(m.outro ?? []).map((t) => `<p style="margin:0 0 10px;font:14px/1.6 ${FONT};color:${MUTED}">${esc(t)}</p>`).join('')}</div>` : ''}
  </td></tr>
  <tr><td align="center" style="background:#0b0a08;border-radius:0 0 14px 14px;padding:26px 24px 28px">
   ${base ? `<table role="presentation" cellpadding="0" cellspacing="0"><tr>${social.map(([u, f, n]) => `<td style="padding:0 7px"><a href="${esc(u)}" style="text-decoration:none">${img(`${f}.png`, 40, 40, n)}</a></td>`).join('')}</tr></table>` : `<div style="font:13px ${FONT}">${social.map(([u, , n]) => `<a href="${esc(u)}" style="color:${GOLD};margin:0 8px">${n}</a>`).join('')}</div>`}
   <p style="margin:16px 0 4px;font:13px/1.5 ${FONT};color:#d8d2c4"><a href="mailto:${SITE.email}" style="color:#d8d2c4;text-decoration:none">${SITE.email}</a></p>
   <p style="margin:0;font:12px/1.5 ${FONT};color:#8d8676">${esc(SITE.name)} &middot; Hertfordshire</p>
  </td></tr>
 </table>
</td></tr></table></body></html>`;
}
