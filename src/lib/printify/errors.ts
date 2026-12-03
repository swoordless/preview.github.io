/**
 * Safe error mapping for Printify responses.
 *
 * Upstream bodies can contain URLs, request ids and validation text. None of
 * that is copied into the admin UI, logs, or the storefront. Only the HTTP
 * status and a whitelist of validation field names are surfaced.
 */

export interface PrintifyFailure {
  status?: number;
  payload?: unknown;
}

export class PrintifyRequestError extends Error implements PrintifyFailure {
  readonly status?: number;
  readonly payload?: unknown;

  constructor(status: number | undefined, payload: unknown) {
    super("Printify request failed.");
    this.name = "PrintifyRequestError";
    this.status = status;
    this.payload = payload;
  }
}

const STATUS_MESSAGES: Record<number, string> = {
  400: "Printify rejected the product data",
  401: "Printify authorization failed",
  403: "Printify authorization failed",
  404: "The Printify resource was not found",
  409: "Printify is syncing this product",
  422: "Printify rejected a value in the product payload",
  429: "Printify rate limit reached",
};

function asFailure(error: unknown): PrintifyFailure {
  if (error instanceof PrintifyRequestError) {
    return { status: error.status, payload: error.payload };
  }
  if (error instanceof Error) {
    const candidate = error as Error & PrintifyFailure;
    return { status: candidate.status, payload: candidate.payload };
  }
  if (error && typeof error === "object") {
    return error as PrintifyFailure;
  }
  return {};
}

function safeValidationFields(payload: unknown): string[] {
  if (!payload || typeof payload !== "object") return [];
  const errors = (payload as { errors?: unknown }).errors;
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return [];

  return Object.keys(errors)
    .map((key) => key.trim())
    .filter((key) => /^[a-zA-Z0-9_.-]{1,40}$/.test(key))
    .slice(0, 5);
}

/** Convert any Printify failure into a short, credential-free admin message. */
export function printifyErrorMessage(error: unknown): string {
  const { status, payload } = asFailure(error);
  const base =
    (typeof status === "number" && STATUS_MESSAGES[status]) ||
    "Printify is temporarily unavailable";

  const fields = safeValidationFields(payload);
  const detail = fields.length > 0 ? ` (${fields.join(", ")})` : "";
  const statusSuffix = typeof status === "number" ? ` (${status})` : "";

  return `${base}${detail}${statusSuffix}. Try again or check the product data.`;
}
