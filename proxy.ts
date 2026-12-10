import NextAuth from 'next-auth';
import authConfig from './auth.config';

const { auth } = NextAuth(authConfig);

// Optimistic routing only. Every private data read & action checks the session again.
export default auth;

export const config = {
  matcher: [
    '/((?!api/auth|api/reminders/shifts|login|signup|forgot-password|reset-password|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icon|apple-icon).*)',
  ],
};
