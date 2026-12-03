/**
 * Only same-origin, absolute paths are allowed as post-login destinations.
 * Without this an attacker could turn the login form into an open redirect.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback = "/account",
): string {
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\")) return fallback;

  try {
    // Re-parse against a fixed origin: URL parsers strip embedded control
    // characters before resolving an authority, so a string that merely starts
    // with "/" can still become an external navigation.
    const base = "https://same-origin.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
