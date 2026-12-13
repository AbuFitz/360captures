import { SITE } from './site';

/** Plain, table-based HTML that survives Outlook, Gmail and Apple Mail. All styles inline; no web fonts, no scripts. */
const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const INK = '#171512', GOLD = '#C8A65D', GOLD_DK = '#9a7a2e', MUTED = '#77716a', LINE = '#ebe6da', NIGHT = '#000000';
// Plus Jakarta Sans is loaded for clients that allow web fonts (Apple Mail, iOS Mail); everything else gets the closest clean system sans.
const FONT = "'Plus Jakarta Sans','Avenir Next','Helvetica Neue',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const DISPLAY = FONT;

export type Row = [label: string, value: string | string[]];
export type Feature = { day: string; monthYear: string; weekday: string; heading: string; lines: string[] };
export type Mail = {
  preheader: string;
  kicker?: string;              // small gold label above the headline
  title: string;                // main heading (white on the dark hero)
  intro?: string[];
  feature?: Feature;            // the "ticket": big date beside the event and place
  rows?: Row[];                 // supporting details
  quote?: { label: string; text: string };
  notice?: string;
  steps?: { title: string; steps: string[] };
  button?: { label: string; url: string };
  outro?: string[];
  text: string;
};

export const siteBase = () => (process.env.SITE_URL ?? '').replace(/\/$/, '');

function details(rows: Row[]) {
  const r = rows.filter(([, v]) => (Array.isArray(v) ? v.length : v));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 0">${r.map(([k, v]) => `
    <tr><td valign="top" width="34%" style="padding:13px 12px 13px 0;border-top:1px solid ${LINE};font:600 11px/1.6 ${FONT};letter-spacing:.12em;text-transform:uppercase;color:${MUTED}">${esc(k)}</td>
    <td valign="top" style="padding:11px 0;border-top:1px solid ${LINE};font:16px/1.55 ${FONT};color:${INK}">${(Array.isArray(v) ? v : [v]).map(esc).join('<br>')}</td></tr>`).join('')}</table>`;
}

function ticket(f: Feature) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 30px"><tr>
   <td valign="top" width="128" style="padding:0 22px 0 0;border-right:2px solid ${GOLD}">
     <div style="font:700 60px/1 ${DISPLAY};color:${INK};letter-spacing:-.03em">${esc(f.day)}</div>
     <div style="margin-top:8px;font:700 12px/1.4 ${FONT};letter-spacing:.14em;text-transform:uppercase;color:${GOLD_DK}">${esc(f.monthYear)}</div>
     <div style="font:13px/1.5 ${FONT};color:${MUTED}">${esc(f.weekday)}</div></td>
   <td valign="top" style="padding:2px 0 0 24px">
     <div style="font:700 21px/1.3 ${DISPLAY};color:${INK};letter-spacing:-.01em">${esc(f.heading)}</div>
     <div style="margin-top:8px;font:15px/1.65 ${FONT};color:${MUTED}">${f.lines.map(esc).join('<br>')}</div></td>
  </tr></table>`;
}

/** Dark hero, light body, dark footer; edge to edge. Table-based with inline styles so it holds up in Outlook, Gmail and Apple Mail. */
export function renderHtml(m: Mail): string {
  const base = siteBase();
  const img = (f: string, w: number, h: number, alt: string) => base ? `<img src="${base}/email/${f}" width="${w}" height="${h}" alt="${esc(alt)}" style="display:block;border:0;outline:none;height:${h}px;width:${w}px">` : esc(alt);
  const social = [[SITE.instagram, 'instagram', 'Instagram'], [SITE.tiktok, 'tiktok', 'TikTok'], [SITE.facebook, 'facebook', 'Facebook']] as const;
  const p = (t: string) => `<p style="margin:0 0 16px;font:17px/1.65 ${FONT};color:${INK}">${esc(t)}</p>`;
  const wrap = (bg: string, inner: string, pad: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${bg}" style="background:${bg}"><tr><td align="center" bgcolor="${bg}" style="background:${bg};padding:${pad}"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px"><tr><td>${inner}</td></tr></table></td></tr></table>`;
  const hero = `
    <div style="text-align:center">${base ? `<a href="${base}" style="text-decoration:none;display:inline-block">${img('logo.png', 112, 83, SITE.name)}</a>` : `<span style="font:700 16px ${FONT};color:#ffffff">${esc(SITE.name)}</span>`}</div>
    <div style="height:1px;line-height:1px;background:linear-gradient(90deg,transparent,${GOLD},transparent);background-color:${GOLD};opacity:.55;margin:26px 0 30px">&nbsp;</div>
    ${m.kicker ? `<div style="font:700 12px/1.4 ${FONT};letter-spacing:.2em;text-transform:uppercase;color:${GOLD};margin-bottom:14px">${esc(m.kicker)}</div>` : ''}
    <h1 style="margin:0;font:700 32px/1.15 ${DISPLAY};color:#ffffff;letter-spacing:-.02em">${esc(m.title)}</h1>`;
  const body = `
    ${(m.intro ?? []).map(p).join('')}
    ${m.feature ? ticket(m.feature) : ''}
    ${m.rows ? details(m.rows) : ''}
    ${m.quote ? `<p style="margin:30px 0 6px;font:600 11px ${FONT};letter-spacing:.12em;text-transform:uppercase;color:${MUTED}">${esc(m.quote.label)}</p><p style="margin:0;padding-left:16px;border-left:2px solid ${GOLD};font:16px/1.65 ${FONT};color:${INK};white-space:pre-wrap">${esc(m.quote.text)}</p>` : ''}
    ${m.notice ? `<p style="margin:30px 0 0;font:15px/1.65 ${FONT};color:${INK}"><span style="display:inline-block;width:8px;height:8px;border-radius:4px;background:${GOLD};margin-right:9px"></span><strong>${esc(m.notice)}</strong></p>` : ''}
    ${m.steps ? `<h2 style="margin:40px 0 6px;font:700 20px ${DISPLAY};color:${INK};letter-spacing:-.01em">${esc(m.steps.title)}</h2><table role="presentation" cellpadding="0" cellspacing="0" width="100%">${m.steps.steps.map((s, i) => `<tr><td valign="top" width="44" style="padding:10px 0;font:800 26px/1.1 ${DISPLAY};color:${GOLD}">${i + 1}</td><td style="padding:11px 0;font:16px/1.6 ${FONT};color:${INK}">${esc(s)}</td></tr>`).join('')}</table>` : ''}
    ${m.button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:34px 0 0"><tr><td style="background:${GOLD};border-radius:999px"><a href="${esc(m.button.url)}" style="display:inline-block;padding:15px 30px;font:700 15px ${FONT};color:#0b0a08;text-decoration:none">${esc(m.button.label)}</a></td></tr></table>` : ''}
    ${(m.outro ?? []).length ? `<div style="margin-top:34px">${(m.outro ?? []).map((t) => `<p style="margin:0 0 10px;font:15px/1.6 ${FONT};color:${MUTED}">${esc(t)}</p>`).join('')}</div>` : ''}`;
  const foot = `
    ${base ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>${social.map(([u, f, n]) => `<td style="padding:0 11px"><a href="${esc(u)}" style="text-decoration:none">${img(`${f}.png`, 26, 26, n)}</a></td>`).join('')}</tr></table>` : `<div style="font:14px ${FONT};text-align:center">${social.map(([u, , n]) => `<a href="${esc(u)}" style="color:${GOLD};margin:0 8px">${n}</a>`).join('')}</div>`}
    <p style="margin:18px 0 4px;text-align:center;font:15px/1.5 ${FONT}"><a href="mailto:${SITE.email}" style="color:#ffffff;text-decoration:none">${SITE.email}</a></p>
    <p style="margin:0;text-align:center;font:13px/1.5 ${FONT};color:#8d8676">${esc(SITE.name)} &middot; Hertfordshire</p>`;
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><style>@font-face{font-family:"Plus Jakarta Sans";font-style:normal;font-weight:200 800;font-display:swap;src:url(${base}/email/plus-jakarta-sans.woff2) format("woff2")}:root{color-scheme:light dark}</style><title>${esc(m.title)}</title></head>
<body bgcolor="#000000" style="margin:0;padding:0;background:#000000">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(m.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
${wrap(NIGHT, hero, '36px 24px 44px')}
${wrap('#ffffff', body, '42px 24px 46px')}
${wrap(NIGHT, foot, '34px 24px 38px')}
</body></html>`;
}
