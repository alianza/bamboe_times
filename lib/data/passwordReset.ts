import 'server-only';
import dbConnect from '../dbConnect';
import { hashToken } from '../passwords';
import PasswordResetToken from '@/models/PasswordResetToken';

/**
 * Check if a token from a password reset link exists and hasn't expired
 */
export async function isResetTokenValid(token: string) {
  await dbConnect();
  return !!(await PasswordResetToken.exists({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }));
}
