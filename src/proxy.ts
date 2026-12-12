import { NextResponse, type NextRequest } from 'next/server';

/**
 * Management portal on its own hostname (e.g. manage.360captures-events.co.uk).
 * Set MANAGE_HOST to that hostname. While it is unset nothing changes and the portal stays at /admin on the main site.
 *  - on the manage host, "/" opens the portal and "/login" opens sign-in; the public site is not served there
 *  - on the main host, /admin and /staff redirect to the manage host
 */
const PORTAL = /^\/(admin|staff|api|_next|icons|media|brand|email|favicon\.ico|icon\.png|apple-icon\.png|manifest\.webmanifest)(\/|$)/;
export function proxy(req: NextRequest) {
  const manage = (process.env.MANAGE_HOST ?? '').toLowerCase();
  if (!manage) return NextResponse.next();
  const host = (req.headers.get('host') ?? '').toLowerCase().split(':')[0];
  const { pathname, search } = req.nextUrl;
  if (host === manage) {
    if (pathname === '/') return NextResponse.rewrite(new URL('/admin', req.url));
    if (pathname === '/login') return NextResponse.rewrite(new URL('/admin/login', req.url));
    if (!PORTAL.test(pathname)) return NextResponse.redirect(new URL('/', req.url));
    const res = NextResponse.next(); res.headers.set('X-Robots-Tag', 'noindex, nofollow'); return res;
  }
  if (/^\/(admin|staff)(\/|$)/.test(pathname) && host !== 'localhost' && !host.endsWith('.vercel.app')) {
    return NextResponse.redirect(new URL(`${pathname}${search}`, `https://${manage}`));
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };
