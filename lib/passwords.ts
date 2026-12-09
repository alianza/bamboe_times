import 'server-only';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keyLength: number) => Promise<Buffer>;
const KEY_LENGTH = 64;

/**
 * Hash a password with scrypt and a random salt
 * @param password {string}
 * @returns {Promise<string>} - "scrypt$<salt>$<hash>"
 */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password.normalize('NFKC'), salt, KEY_LENGTH);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

/**
 * Check a password against a hash created by hashPassword
 */
export async function verifyPassword(password: string, storedHash: string | null | undefined) {
  const [algorithm, salt, hash] = storedHash?.split('$') ?? [];
  if (algorithm !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  const actual = await scryptAsync(password.normalize('NFKC'), Buffer.from(salt, 'base64url'), expected.length);
  return timingSafeEqual(actual, expected);
}

/** A random token for links in emails */
export const createToken = () => randomBytes(32).toString('base64url');

/** Tokens are stored hashed, so a leaked database can't be used to reset passwords */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
