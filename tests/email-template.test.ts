import { describe, expect, it } from 'vitest';
import { renderHtml } from '../src/lib/email-template';

describe('email template', () => {
  const m = { preheader: 'pre', title: 'Hello <b>', rows: [['Venue', ['The Old Barn', '14 Mill Lane', 'Watford', 'WD17 1AB']], ['Empty', '']] as [string, string | string[]][], quote: { label: 'Message', text: '<script>x</script>' }, button: { label: 'Open', url: 'https://example.test/a?b=1&c=2' }, text: '' };
  const html = renderHtml(m);
  it('shows every address line and skips empty rows', () => { expect(html).toContain('The Old Barn<br>14 Mill Lane<br>Watford<br>WD17 1AB'); expect(html).not.toContain('Empty'); });
  it('escapes customer-supplied text', () => { expect(html).not.toContain('<script>'); expect(html).toContain('&lt;script&gt;'); expect(html).toContain('Hello &lt;b&gt;'); });
  it('keeps the link intact and includes the social links', () => { expect(html).toContain('https://example.test/a?b=1&amp;c=2'); expect(html).toContain('instagram.com'); expect(html).toContain('tiktok.com'); expect(html).toContain('facebook.com'); });
});
