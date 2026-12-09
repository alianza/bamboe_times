import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';

/**
 * Lightweight auth config without database access, safe to use in proxy.ts.
 * The full config (database adapter, email & password login) lives in auth.ts.
 */
export default {
  providers: [Google],
  pages: { signIn: '/login', error: '/login' },
  session: { strategy: 'jwt' },
  callbacks: {
    authorized: ({ auth }) => !!auth?.user,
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
