import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

/**
 * Baseline response headers applied to every route, including API route
 * handlers and /public files (Next.js evaluates `headers()` before the
 * filesystem).
 *
 * The Content-Security-Policy is intentionally **report-only**. A strict,
 * enforcing CSP needs a per-request nonce (see the Next.js CSP guide) and an
 * audited allowlist of the Stripe, PayPal and Vercel Analytics origins. Shipping
 * an untested enforcing policy could break checkout, so we start in reporting
 * mode, collect violations, then promote it once the allowlist is verified.
 */
function normalizedCsp(value: string): string {
  return value.replace(/\s{2,}/g, " ").trim();
}

const reportOnlyCsp = normalizedCsp(`
  default-src 'self';
  base-uri 'self';
  object-src 'none';
  form-action 'self';
  frame-ancestors 'none';
  img-src 'self' data: blob: https://res.cloudinary.com https://*.paypal.com;
  font-src 'self' data:;
  style-src 'self' 'unsafe-inline';
  script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.paypal.com https://www.paypalobjects.com https://va.vercel-scripts.com https://*.vercel-scripts.com;
  connect-src 'self' https://api.stripe.com https://*.paypal.com https://*.vercel-scripts.com https://vitals.vercel-insights.com;
  frame-src https://js.stripe.com https://hooks.stripe.com https://www.paypal.com https://*.paypal.com;
  upgrade-insecure-requests;
`);

const nextConfig: NextConfig = {
  // Deliberately not enabling `cacheComponents` / `partialPrefetching` yet.
  // The storefront will rely on cookies, auth sessions and per-user carts;
  // standard Next.js rendering semantics are more predictable for that.
  // Re-enable once dynamic boundaries (Suspense) are fully mapped out.
  turbopack: {
    // Pin the workspace root. Without this, Next.js walks up to C:\Users\moham
    // and finds an unrelated package-lock.json outside the repository.
    root: projectRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Product imagery will be served from Cloudinary in production.
    // Placeholder renders are local SVG components, so no remote patterns are
    // needed yet. Add remotePatterns here when Cloudinary is wired up.
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
  async headers() {
    const baseHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value:
          "camera=(), microphone=(), geolocation=(), browsing-topics=(), payment=(self)",
      },
      {
        key: "Content-Security-Policy-Report-Only",
        value: reportOnlyCsp,
      },
    ];

    // HSTS must not be sent from localhost, and should only be sent over HTTPS
    // in production, otherwise local development would be pinned to HTTPS.
    const productionHeaders =
      process.env.NODE_ENV === "production"
        ? [
            ...baseHeaders,
            {
              key: "Strict-Transport-Security",
              value: "max-age=63072000; includeSubDomains; preload",
            },
          ]
        : baseHeaders;

    return [{ source: "/:path*", headers: productionHeaders }];
  },
};

export default nextConfig;
