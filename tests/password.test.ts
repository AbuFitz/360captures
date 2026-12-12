import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { hashPassword, verifyPassword } from '../src/lib/tokens';

describe('password hashing', () => {
  it('verifies the right password and rejects a wrong one', () => {
    const h = hashPassword('correct horse battery');
    expect(h.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword('correct horse battery', h)).toBe(true);
    expect(verifyPassword('correct horse batterz', h)).toBe(false);
  });
  it('uses a fresh salt each time', () => { expect(hashPassword('same-password-1')).not.toBe(hashPassword('same-password-1')); });
  it('never throws on a malformed or placeholder hash (unknown-email path)', () => {
    for (const bad of ['scrypt$00$00', 'scrypt$', 'garbage', '', 'scrypt$zz$zz', 'scrypt$00$' + 'ab'.repeat(64)]) expect(verifyPassword('anything', bad)).toBe(false);
  });
});
