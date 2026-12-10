'use server';

import { headers } from 'next/headers';
import { AuthError } from 'next-auth';
import { ObjectId } from 'mongodb';
import { auth, signIn, signOut } from '@/auth';
import dbConnect from '../dbConnect';
import { sendEmail } from '../email';
import { getUsersCollection, normalizeEmail } from '../users';
import { createToken, hashPassword, hashToken } from '../passwords';
import { getPasswordError, isEmail } from '../commonUtils';
import { getPushDeviceId, removePushDevice } from '../pushSubscriptions';
import PasswordResetToken from '@/models/PasswordResetToken';
import type { ActionResult, ActionState } from '../types';

const RESET_LINK_VALID_MS = 60 * 60 * 1000;
/** Don't send more than one reset email per account per minute */
const RESET_THROTTLE_MS = 60 * 1000;

export async function signInWithGoogle() {
  await signIn('google', { redirectTo: '/calendar' });
}

export async function signInWithDevLogin(formData: FormData) {
  await signIn('dev', { email: formData.get('email'), redirectTo: '/calendar' });
}

export async function signOutAction() {
  if (await getPushDeviceId()) {
    const userId = (await auth())?.user?.id;
    if (userId) {
      try {
        await removePushDevice(userId);
      } catch {
        console.error('Unable to remove the push device during sign-out.');
      }
    }
  }
  await signOut({ redirectTo: '/login' });
}

async function signInWithCredentials(email: string, password: string): Promise<ActionResult> {
  try {
    await signIn('password', { email, password, redirectTo: '/calendar' });
    return { success: true };
  } catch (error) {
    // A successful sign in redirects by throwing, which must be re-thrown
    if (error instanceof AuthError) return { success: false, error: 'Wrong email or password' };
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
  if (!isEmail(email)) return { success: false, error: 'Please enter a valid email address' };
  const passwordError = getPasswordError(password, String(formData.get('confirmPassword') ?? ''));
  if (passwordError) return { success: false, error: passwordError };

  const users = await getUsersCollection();
  if (await users.findOne({ email })) {
    return {
      success: false,
      error: 'There is already an account with this email. Sign in, or use "Forgot password" to set a password.',
    };
  }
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
  if (!isEmail(email)) return { success: false, error: 'Please enter a valid email address' };
  const message = `If there's an account for ${email}, you'll receive an email with a link to choose a new password.`;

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

    const url = `${await getAppUrl()}/reset-password?token=${token}`;
    await sendEmail({
      to: email,
      subject: 'Reset your Bamboe Times password',
      text: `Hi ${user.name ?? ''},\n\nOpen this link to choose a new password:\n${url}\n\nThe link is valid for 1 hour. Didn't ask for this? Then you can ignore this email.`,
      html: `<p>Hi ${escapeHtml(user.name ?? '')},</p>
<p><a href="${url}">Choose a new password</a> for Bamboe Times.</p>
<p>The link is valid for 1 hour. Didn't ask for this? Then you can ignore this email.</p>`,
    });

    return { success: true, message };
  } catch (error) {
    console.error(error);
    return { success: false, error: 'The email could not be sent. Please try again later.' };
  }
}

/**
 * Set a new password with a token from a reset link and sign in
 */
export async function resetPassword(_prevState: ActionState, formData: FormData): Promise<ActionResult> {
  const token = String(formData.get('token') ?? '');
  const password = String(formData.get('password') ?? '');
  const passwordError = getPasswordError(password, String(formData.get('confirmPassword') ?? ''));
  if (passwordError) return { success: false, error: passwordError };

  await dbConnect();
  // Deleting the token right away makes sure a link can only be used once
  const resetToken = await PasswordResetToken.findOneAndDelete({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!resetToken) return { success: false, error: 'This link is invalid or has expired. Please request a new one.' };

  const user = await (
    await getUsersCollection()
  ).findOneAndUpdate(
    { _id: new ObjectId(resetToken.userId) },
    // Opening the link proves the email address belongs to the user
    { $set: { passwordHash: await hashPassword(password), emailVerified: new Date() } },
    { returnDocument: 'after' },
  );
  await PasswordResetToken.deleteMany({ userId: resetToken.userId });
  if (!user) return { success: false, error: 'This account no longer exists' };

  return signInWithCredentials(user.email, password);
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
