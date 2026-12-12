import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import authConfig from './auth.config';
import { routing } from './i18n/routing';

const { auth } = NextAuth(authConfig);
const intlMiddleware = createMiddleware(routing);

const PUBLIC_PATHS = ['/', '/login', '/signup', '/forgot-password', '/reset-password'];
/** Pages signed-in users skip, going straight to their calendar. The home page stays reachable with "/?home". */
const SIGNED_OUT_PATHS = ['/', '/login', '/signup'];

/** Split "/nl/calendar" into "/nl" & "/calendar" */
function splitLocalePrefix(pathname: string) {
  const prefixed = routing.locales.find((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`));
  if (!prefixed) return { prefix: '', path: pathname };
  return { prefix: `/${prefixed}`, path: pathname.slice(prefixed.length + 1) || '/' };
}

// Optimistic routing only. Every private data read & action checks the session again.
export default auth((request) => {
  const { prefix, path } = splitLocalePrefix(request.nextUrl.pathname);
  const signedIn = !!request.auth?.user;

  const showHome = path === '/' && request.nextUrl.searchParams.has('home');
  if (signedIn && SIGNED_OUT_PATHS.includes(path) && !showHome) {
    return NextResponse.redirect(new URL(`${prefix}/calendar`, request.nextUrl));
  }
  if (!signedIn && !PUBLIC_PATHS.includes(path)) {
    const loginUrl = new URL(`${prefix}/login`, request.nextUrl);
    loginUrl.searchParams.set('callbackUrl', request.nextUrl.href);
    return NextResponse.redirect(loginUrl);
  }

  return intlMiddleware(request);
});

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|_vercel|favicon.ico|manifest.webmanifest|sw.js|icon|apple-icon|.*\\..*).*)',
  ],
};
