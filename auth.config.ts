import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import { NextResponse } from 'next/server';

/**
 * Lightweight auth config without database access, safe to use in proxy.ts.
 * The full config (database adapter, email & password login) lives in auth.ts.
 */
export default {
  providers: [Google],
  pages: { signIn: '/login', error: '/login' },
  session: { strategy: 'jwt' },
  callbacks: {
    authorized({ auth, request }) {
      if (request.nextUrl.pathname !== '/') return !!auth?.user;
      // Signed-in users go to their calendar, unless they open the home page with "/?home"
      if (!auth?.user || request.nextUrl.searchParams.has('home')) return true;

      return NextResponse.redirect(new URL('/calendar', request.nextUrl));
    },
    jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      session.user.id = (token.id as string) || token.sub!;
      return session;
    },
  },
} satisfies NextAuthConfig;
