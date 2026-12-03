/**
 * Origin checks for state-changing requests.
 *
 * The session cookie is `SameSite=Lax`, which already blocks cross-site POSTs
 * from a browser. This adds a second, explicit check on the routes that move
 * money or create accounts, so a misconfigured cookie attribute cannot silently
 * turn into CSRF.
 *
 * Non-browser clients (server-to-server, tests) may omit `Origin`. Browsers
 * always send `Sec-Fetch-Site`, so a request that has neither header is treated
 * as a non-browser call and allowed; anything the browser marks as cross-site
 * is rejected.
 */

function hostOf(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

export function isSameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) return true;

  const originHost = hostOf(origin);
  if (!originHost) return false;

  const requestHost = hostOf(request.url);
  if (requestHost && originHost === requestHost) return true;

  const configured = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  const configuredHost = configured ? hostOf(configured) : null;
  if (configuredHost && originHost === configuredHost) return true;

  // Vercel always exposes the deployment host even when the public URL differs.
  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl && originHost === vercelUrl) return true;

  return false;
}
