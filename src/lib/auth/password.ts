import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/**
 * Password hashing.
 *
 * Uses Node's built-in scrypt so no native module has to be compiled on
 * Vercel. The stored format is self-describing, which leaves room to add a
 * new scheme later without invalidating existing hashes:
 *
 *   scrypt$<salt base64url>$<derived key base64url>
 */

const scrypt = promisify(scryptCallback);

const SCHEME = "scrypt";
const SALT_BYTES = 16;
const KEY_BYTES = 64;

/** scrypt is deliberately slow; cap the input so a huge body cannot stall us. */
export const PASSWORD_MAX_LENGTH = 200;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derived = (await scrypt(
    password.normalize("NFKC"),
    salt,
    KEY_BYTES,
  )) as Buffer;

  return `${SCHEME}$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [scheme, saltPart, keyPart] = storedHash.split("$");

  if (scheme !== SCHEME || !saltPart || !keyPart) {
    return false;
  }

  const salt = Buffer.from(saltPart, "base64url");
  const expected = Buffer.from(keyPart, "base64url");

  if (salt.length === 0 || expected.length === 0) {
    return false;
  }

  const derived = (await scrypt(
    password.normalize("NFKC"),
    salt,
    expected.length,
  )) as Buffer;

  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
