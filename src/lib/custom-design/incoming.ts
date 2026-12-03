import { verifyDesignToken } from "./token";
import { isCustomDesignRef, type CustomDesignRef } from "./types";

/** A request the customer can fix, as opposed to a server fault. */
export class CheckoutValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutValidationError";
  }
}

/**
 * The only route by which artwork enters an order. A browser can send any ref
 * it likes, but the HMAC token must still match the path, type and size, and the
 * path must be one we generated for private storage.
 */
export function validateIncomingDesign(
  value: unknown,
): CustomDesignRef | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isCustomDesignRef(value)) {
    throw new CheckoutValidationError(
      "The uploaded artwork is no longer available. Please upload it again.",
    );
  }

  const design = value;
  const payload = verifyDesignToken(design.token);
  if (
    !payload ||
    payload.pathname !== design.pathname ||
    payload.contentType !== design.contentType ||
    payload.size !== design.size
  ) {
    throw new CheckoutValidationError(
      "The uploaded artwork is no longer available. Please upload it again.",
    );
  }

  return design;
}
