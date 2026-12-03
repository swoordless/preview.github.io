/**
 * Single source of truth for brand-level configuration.
 *
 * Values that must change per environment live in environment variables; this
 * file only holds presentation constants and defaults.
 */

import { emailAddresses } from "../email/addresses";

export const siteConfig = {
  name: "Foldren",
  wordmark: "Foldren.",
  // The registered entity is provided by the owner through the environment.
  // Until it is, we show the trading name rather than inventing a company.
  legalName:
    process.env.NEXT_PUBLIC_BUSINESS_LEGAL_NAME?.trim() || "Foldren",
  tagline: "Cases, considered.",
  description:
    "Precision-printed phone cases, made to order, and shipped with tracking to the countries we serve.",
  // Production domain. Override with NEXT_PUBLIC_APP_URL (or NEXT_PUBLIC_SITE_URL)
  // per environment; defaults to the live Vercel production alias.
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://forma-storefront-inky.vercel.app"),
  locale: "en-US",
  currency: "USD",
  // Official public inboxes. Shared with email templates and server config via
  // src/lib/email/addresses.ts so no page repeats an address.
  supportEmail: emailAddresses.support,
  businessEmail: emailAddresses.business,
  // Social profile URLs are owner-provided. `null` hides the icon rather than
  // linking to a placeholder profile.
  social: {
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM?.trim() || null,
    pinterest: process.env.NEXT_PUBLIC_SOCIAL_PINTEREST?.trim() || null,
  },
} as const;

export const mainNav = [
  { label: "Shop all", href: "/shop" },
  { label: "New arrivals", href: "/shop?collection=new" },
  { label: "Best sellers", href: "/shop?collection=best-sellers" },
  { label: "About", href: "/about" },
] as const;

export const footerNav = {
  shop: [
    { label: "All cases", href: "/shop" },
    { label: "New arrivals", href: "/shop?collection=new" },
    { label: "Best sellers", href: "/shop?collection=best-sellers" },
    { label: "Minimal", href: "/shop?category=minimal" },
    { label: "Art", href: "/shop?category=art" },
  ],
  support: [
    { label: "Contact", href: "/contact" },
    { label: "FAQ", href: "/faq" },
    { label: "Shipping", href: "/shipping" },
    { label: "Returns & refunds", href: "/returns" },
    { label: "Track an order", href: "/account/orders" },
  ],
  company: [
    { label: "About us", href: "/about" },
    { label: "Our production", href: "/about#production" },
    { label: "Sustainability", href: "/about#sustainability" },
  ],
  legal: [
    { label: "Privacy policy", href: "/privacy" },
    { label: "Terms & conditions", href: "/terms" },
    { label: "Cookie policy", href: "/cookies" },
    { label: "Refund policy", href: "/refund-policy" },
    { label: "Your data requests", href: "/data-requests" },
  ],
} as const;

/**
 * Trust signals reused across the storefront.
 *
 * Every line here is a statement we can stand behind. No durability rating, no
 * "eco" claim, no review count: those would need supplier documentation or
 * verified customer reviews first.
 */
export const trustPoints = [
  {
    title: "Printed to order",
    description:
      "Your case is printed after you order it, through our production partner, rather than made in advance and stored.",
  },
  {
    title: "Delivery priced by destination",
    description:
      "Shipping options and their cost are shown at checkout, before you pay, based on the country you enter.",
  },
  {
    title: "30-day returns",
    description:
      "Changed your mind? Return an unused case within 30 days. See the refund policy for the conditions.",
  },
  {
    title: "Secure checkout",
    description:
      "Payment is handled by our payment provider. Foldren never sees or stores your card details.",
  },
] as const;
