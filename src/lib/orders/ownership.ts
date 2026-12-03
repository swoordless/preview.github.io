/**
 * Object-level authorization for customer-owned resources.
 *
 * Keeping this pure lets the ownership rule be tested without a database and
 * keeps Stripe and PayPal settlement paths consistent.
 */

export function isOrderOwner(
  sessionUserId: string | null | undefined,
  orderUserId: unknown,
): boolean {
  if (!sessionUserId || orderUserId === null || orderUserId === undefined) {
    return false;
  }

  return String(sessionUserId) === String(orderUserId);
}
