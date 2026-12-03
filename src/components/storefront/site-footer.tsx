import Link from "next/link";
import { Mail, ShieldCheck } from "lucide-react";

import { InstagramIcon } from "@/components/brand/social-icons";
import { Wordmark } from "@/components/brand/wordmark";
import { CookieSettingsButton } from "@/components/consent/cookie-consent";
import { siteConfig, footerNav } from "@/lib/config/site";
import { isPayPalConfigured } from "@/lib/paypal/config";
import { isStripeConfigured } from "@/lib/stripe/config";

import { NewsletterForm } from "./newsletter-form";

const columns = [
  { title: "Shop", links: footerNav.shop },
  { title: "Support", links: footerNav.support },
  { title: "Company", links: footerNav.company },
  { title: "Legal", links: footerNav.legal },
] as const;

export function SiteFooter() {
  const year = new Date().getFullYear();

  // Name only the providers that can actually take money right now.
  const providers = [
    isPayPalConfigured() ? "PayPal" : null,
    isStripeConfigured() ? "Stripe" : null,
  ].filter(Boolean);
  const secureCheckout =
    providers.length > 0
      ? `Secure checkout by ${providers.join(" or ")}`
      : "Secure checkout";

  return (
    <footer className="mt-16 border-t border-line bg-paper">
      <div className="container-page">
        {/* Newsletter */}
        <div className="grid gap-10 border-b border-line py-14 md:grid-cols-2 md:items-center md:gap-16 md:py-16">
          <div>
            <p className="text-eyebrow text-muted-foreground">Newsletter</p>
            <h2 className="mt-3 text-balance text-[1.75rem] leading-[1.1] font-medium tracking-[-0.035em] text-ink sm:text-[2.25rem]">
              New designs,{" "}
              <span className="font-editorial font-normal">first.</span>
            </h2>
            <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
              Small drops, studio notes and early access. No noise, no daily
              reminders.
            </p>
          </div>
          <NewsletterForm className="md:max-w-md md:justify-self-end" />
        </div>

        {/* Link columns */}
        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)] lg:gap-8">
          <div className="max-w-xs">
            <Wordmark />
            <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
              Precision-printed phone cases, made to order, shipped with
              tracking to the countries we serve.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {siteConfig.social.instagram ? (
                <a
                  href={siteConfig.social.instagram}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label="Foldren on Instagram"
                  className="focus-ring flex size-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-secondary"
                >
                  <InstagramIcon className="size-4" />
                </a>
              ) : null}
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                aria-label={`Email ${siteConfig.name} support`}
                className="focus-ring flex size-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-secondary"
              >
                <Mail className="size-4" strokeWidth={1.6} />
              </a>
            </div>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="text-eyebrow text-muted-foreground">
                {column.title}
              </h3>
              <ul className="mt-2 space-y-0">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="focus-ring inline-flex min-h-11 min-w-6 items-center rounded-sm text-[0.8125rem] text-ink/80 transition-colors hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                {column.title === "Legal" ? (
                  <li>
                    <CookieSettingsButton />
                  </li>
                ) : null}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-4 border-t border-line py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteConfig.legalName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/contact"
              className="focus-ring inline-flex min-h-11 items-center rounded-sm hover:text-ink"
            >
              Contact us
            </Link>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" strokeWidth={1.6} />
              {secureCheckout}
            </span>
            <span aria-hidden="true" className="hidden text-line sm:inline">
              |
            </span>
            <span>{siteConfig.currency}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
