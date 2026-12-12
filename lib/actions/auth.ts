'use server';

import { headers } from 'next/headers';
import { AuthError } from 'next-auth';
import { ObjectId } from 'mongodb';
import { signIn, signOut } from '@/auth';
import dbConnect from '../dbConnect';
import { sendEmail } from '../email';
import { getUsersCollection, normalizeEmail } from '../users';
import { createToken, hashPassword, hashToken } from '../passwords';
import { getPasswordError, isEmail, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../commonUtils';
import { getActionLocale, getActionTranslations } from '../serverUtils';
import { getPathname } from '@/i18n/navigation';
import PasswordResetToken from '@/models/PasswordResetToken';
import type { ActionResult, ActionState } from '../types';

const RESET_LINK_VALID_MS = 60 * 60 * 1000;
/** Don't send more than one reset email per account per minute */
const RESET_THROTTLE_MS = 60 * 1000;

/** A path in the locale of the page the action is called from */
const localePath = async (href: string) => getPathname({ href, locale: await getActionLocale() });

/** Translated password error, if the password is invalid */
async function getPasswordErrorMessage(password: string, confirmPassword: string) {
  const passwordError = getPasswordError(password, confirmPassword);
  if (!passwordError) return null;
  const t = await getActionTranslations('Errors');
  return t(passwordError, { min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH });
}

export async function signInWithGoogle() {
  await signIn('google', { redirectTo: await localePath('/calendar') });
}

export async function signInWithDevLogin(formData: FormData) {
  await signIn('dev', { email: formData.get('email'), redirectTo: await localePath('/calendar') });
}

export async function signOutAction() {
  await signOut({ redirectTo: await localePath('/login') });
}

async function signInWithCredentials(email: string, password: string): Promise<ActionResult> {
  try {
    await signIn('password', { email, password, redirectTo: await localePath('/calendar') });
    return { success: true };
  } catch (error) {
    // A successful sign in redirects by throwing, which must be re-thrown
    if (error instanceof AuthError) {
      return { success: false, error: (await getActionTranslations('Errors'))('wrongCredentials') };
    }
    throw error;
  }
}

/**
 * Sign in with email & password
 */
export async function signInWithPassword(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  return signInWithCredentials(normalizeEmail(formData.get('email')), String(formData.get('password') ?? ''));
}

/**
 * Create an account with email & password and sign in
 */
export async function signUp(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  const email = normalizeEmail(formData.get('email'));
  const name = String(formData.get('name') ?? '').trim() || email.split('@')[0];
  const password = String(formData.get('password') ?? '');
  const t = await getActionTranslations('Errors');
  if (!isEmail(email)) return { success: false, error: t('invalidEmail') };
  const passwordError = await getPasswordErrorMessage(password, String(formData.get('confirmPassword') ?? ''));
  if (passwordError) return { success: false, error: passwordError };

  const users = await getUsersCollection();
  if (await users.findOne({ email })) return { success: false, error: t('emailTaken') };
  await users.insertOne({
    email,
    name: name.slice(0, 100),
    emailVerified: null,
    passwordHash: await hashPassword(password),
  } as Parameters<typeof users.insertOne>[0]);

  return signInWithCredentials(email, password);
}

/** The URL of the app, for links in emails. Not taken from request headers in production, as those can be spoofed. */
async function getAppUrl() {
  if (process.env.AUTH_URL) return new URL(process.env.AUTH_URL).origin;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NODE_ENV === 'development') {
    const host = (await headers()).get('host') ?? 'localhost:3000';
    return `http://${host}`;
  }
  throw new Error('Please set AUTH_URL to the URL of the app');
}

/**
 * Email a password reset link. Always reports success, so it can't be used to find out who has an account.
 */
export async function requestPasswordReset(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  const email = normalizeEmail(formData.get('email'));
  const locale = await getActionLocale();
  const tErrors = await getActionTranslations('Errors');
  if (!isEmail(email)) return { success: false, error: tErrors('invalidEmail') };
  const t = await getActionTranslations('ResetEmail');
  const message = t('sent', { email });

  try {
    await dbConnect();
    const user = await (await getUsersCollection()).findOne({ email });
    if (!user) return { success: true, message };

    const userId = user._id.toString();
    const now = Date.now();
    if (await PasswordResetToken.exists({ userId, createdAt: { $gt: new Date(now - RESET_THROTTLE_MS) } })) {
      return { success: true, message };
    }

    const token = createToken();
    await PasswordResetToken.create({
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(now + RESET_LINK_VALID_MS),
    });

    const url = `${await getAppUrl()}${getPathname({ href: { pathname: '/reset-password', query: { token } }, locale })}`;
    const greeting = t('greeting', { name: user.name ?? '' });
    await sendEmail({
      to: email,
      subject: t('subject'),
      text: `${greeting}\n\n${t('openLink')}\n${url}\n\n${t('validity')}`,
      html: `<p>${escapeHtml(greeting)}</p>
<p><a href="${url}">${escapeHtml(t('linkText'))}</a></p>
<p>${escapeHtml(t('validity'))}</p>`,
    });

    return { success: true, message };
  } catch (error) {
    console.error(error);
    return { success: false, error: tErrors('emailFailed') };
  }
}

/**
 * Set a new password with a token from a reset link and sign in
 */
export async function resetPassword(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  const token = String(formData.get('token') ?? '');
  const password = String(formData.get('password') ?? '');
  const passwordError = await getPasswordErrorMessage(password, String(formData.get('confirmPassword') ?? ''));
  if (passwordError) return { success: false, error: passwordError };
  const t = await getActionTranslations('Errors');

  await dbConnect();
  // Deleting the token right away makes sure a link can only be used once
  const resetToken = await PasswordResetToken.findOneAndDelete({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!resetToken) return { success: false, error: t('resetLinkInvalid') };

  const user = await (
    await getUsersCollection()
  ).findOneAndUpdate(
    { _id: new ObjectId(resetToken.userId) },
    // Opening the link proves the email address belongs to the user
    { $set: { passwordHash: await hashPassword(password), emailVerified: new Date() } },
    { returnDocument: 'after' },
  );
  await PasswordResetToken.deleteMany({ userId: resetToken.userId });
  if (!user) return { success: false, error: t('accountGone') };

  return signInWithCredentials(user.email, password);
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
