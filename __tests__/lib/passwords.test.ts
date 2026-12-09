jest.mock('server-only', () => ({}));

import { createToken, hashPassword, hashToken, verifyPassword } from '@/lib/passwords';
import { getPasswordError, isEmail } from '@/lib/commonUtils';

describe('Passwords', () => {
  it('verifies a hashed password', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash).toMatch(/^scrypt\$/);
    expect(hash).not.toContain('correct horse');
    await expect(verifyPassword('correct horse', hash)).resolves.toBe(true);
    await expect(verifyPassword('wrong horse', hash)).resolves.toBe(false);
  });

  it('uses a random salt', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });

  it.each([undefined, null, '', 'plain', 'bcrypt$a$b'])('rejects invalid hash %p', async (hash) => {
    await expect(verifyPassword('anything', hash)).resolves.toBe(false);
  });

  it('creates unique tokens and hashes them', () => {
    const token = createToken();
    expect(token).not.toBe(createToken());
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toBe(token);
  });

  it.each`
    password           | confirmation       | valid
    ${'short'}         | ${'short'}         | ${false}
    ${'long enough'}   | ${'long enough'}   | ${true}
    ${'long enough'}   | ${'different!'}    | ${false}
    ${'x'.repeat(129)} | ${'x'.repeat(129)} | ${false}
  `('getPasswordError($password) valid: $valid', ({ password, confirmation, valid }) => {
    expect(getPasswordError(password, confirmation) === null).toBe(valid);
  });

  it.each`
    email               | valid
    ${'a@b.nl'}         | ${true}
    ${'name@salon.com'} | ${true}
    ${'no-at.nl'}       | ${false}
    ${'a@b'}            | ${false}
    ${'a b@c.nl'}       | ${false}
  `('isEmail($email) -> $valid', ({ email, valid }) => {
    expect(isEmail(email)).toBe(valid);
  });
});
