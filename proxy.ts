import NextAuth from 'next-auth';
import authConfig from './auth.config';

const { auth } = NextAuth(authConfig);

// Optimistic check only: redirects signed-out users to /login. Every data read & action checks the session again.
export default auth;

export const config = {
  matcher: [
    '/((?!api/auth|login|signup|forgot-password|reset-password|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icon|apple-icon).*)',
  ],
};
