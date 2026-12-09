import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import authConfig from './auth.config';
import dbConnect from '@/lib/dbConnect';
import { getUsersCollection, normalizeEmail, type UserDoc } from '@/lib/users';
import { hashPassword, verifyPassword } from '@/lib/passwords';

export const devLoginEnabled = process.env.NODE_ENV === 'development' && process.env.AUTH_DEV_LOGIN === 'true';

/** Email & password login. Users sign up with lib/actions/auth.ts#signUp */
const passwordLogin = Credentials({
  id: 'password',
  name: 'Email & password',
  credentials: { email: {}, password: {} },
  async authorize(credentials) {
    const email = normalizeEmail(credentials?.email);
    const password = String(credentials?.password ?? '');
    if (!email || !password) return null;
    const user = await (await getUsersCollection()).findOne({ email });
    if (!user?.passwordHash) {
      // Take as long as a real check, so response times don't reveal which emails have an account
      await hashPassword(password);
      return null;
    }
    if (!(await verifyPassword(password, user.passwordHash))) return null;
    return { id: user._id.toString(), email: user.email, name: user.name, image: user.image };
  },
});

/** Local-only login without a password. Never enabled in production builds. */
const devLogin = Credentials({
  id: 'dev',
  credentials: { email: {} },
  async authorize(credentials) {
    const email = normalizeEmail(credentials?.email);
    if (!email) return null;
    const users = await getUsersCollection();
    const existing = await users.findOne({ email });
    if (existing) return { id: existing._id.toString(), email, name: existing.name };
    const name = email.split('@')[0];
    const { insertedId } = await users.insertOne({ email, name, emailVerified: new Date() } as UserDoc);
    return { id: insertedId.toString(), email, name };
  },
});
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  logger: {
    error(error) {
      // A wrong password isn't worth a stack trace in the logs
      if ((error as { type?: string }).type === 'CredentialsSignin') return;
      console.error(error);
    },
  },
  adapter: MongoDBAdapter(async () => (await dbConnect()).connection.getClient()),
  providers: [...authConfig.providers, passwordLogin, ...(devLoginEnabled ? [devLogin] : [])],
});
