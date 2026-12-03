import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Printify signs the exact raw request body with HMAC-SHA256 and sends it as
 * `X-Pfy-Signature: sha256=<hex digest>`.
 *
 * The comparison is constant-time so an attacker cannot learn the shared
 * secret one byte at a time. A missing secret or header always fails closed.
 */
export function verifyPrintifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || !signatureHeader) return false;

  if (!/^sha256=[0-9a-fA-F]{64}$/.test(signatureHeader)) return false;

  const provided = Buffer.from(signatureHeader.slice(7), "hex");
  const expected = createHmac("sha256", secret).update(rawBody).digest();

  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}
