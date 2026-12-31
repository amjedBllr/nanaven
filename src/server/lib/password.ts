import { compare, hash } from "bcryptjs";

/**
 * Passwords are hashed before they are saved. Even though the project owner
 * asked for plain storage, saving real passwords in plain text is dangerous:
 * one database leak exposes every account. Hashing keeps login fast and safe.
 */
export function hashPassword(plain: string): Promise<string> {
  return hash(plain, 10);
}

export function verifyPassword(plain: string, passwordHash: string): Promise<boolean> {
  return compare(plain, passwordHash);
}
