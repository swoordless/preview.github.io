import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  LayoutDashboard,
  Mail,
  MailCheck,
  PackageSearch,
  Settings2,
  Shield,
} from "lucide-react";

import { AccountAuthPanel } from "@/components/account/account-auth-panel";
import { actionPill } from "@/components/account/form-styles";
import { ResendVerificationForm } from "@/components/account/resend-verification-form";
import { SignOutButton } from "@/components/account/sign-out-button";
import { ContentPage } from "@/components/storefront/content-page";
import { accountEmailVerified } from "@/lib/auth/email-verification";
import { isGoogleConfigured } from "@/lib/auth/google";
import { getSessionUser, safeNextPath } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/db/mongoose";
import { siteConfig } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Account",
  description:
    "Sign in or create a Foldren account to continue to checkout and manage your details.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: true },
};

const AUTH_ERRORS: Record<string, string> = {
  google_unavailable: "Google sign-in is not available right now. Please try again later.",
  google_terms:
    "Accept the terms of sale and privacy policy before continuing with Google.",
  google_rate_limit: "Too many sign-in attempts. Please wait a few minutes.",
  google_denied: "Google sign-in was cancelled. No account change was made.",
  google_invalid_state: "That sign-in request expired. Please try again.",
  google_failed: "Google sign-in could not be completed. Please try again.",
  google_unverified:
    "Google did not confirm this email address, so we could not create an account.",
  google_link_conflict:
    "An account with this email already exists. Sign in with your existing method, or contact us to link Google.",
  email_unavailable:
    "Your account was created, but the verification email could not be sent right now. Use “Resend verification link” below.",
};

const ACCOUNT_NOTICES: Record<string, string> = {
  "verify-sent":
    "Your account is ready. We've sent a verification link — check your inbox and spam folder.",
  "password-changed":
    "Password changed. All sign-in sessions were ended; sign in again with your new password.",
  "password-reset":
    "Password reset complete. All sign-in sessions were ended; sign in with your new password.",
};

function ownValue(
  map: Record<string, string>,
  value: string | string[] | undefined,
): string | null {
  const key = Array.isArray(value) ? value[0] : value;
  return key && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
    notice?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const nextParam = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = safeNextPath(nextParam);
  // Own-key lookup only: a plain lookup would inherit keys like "constructor"
  // and pass a function into the Client Component.
  const initialError = ownValue(AUTH_ERRORS, params.error);
  const initialNotice = ownValue(ACCOUNT_NOTICES, params.notice);
  const user = await getSessionUser();
  const configured = isDatabaseConfigured();
  const googleEnabled = isGoogleConfigured();

  if (user) {
    return (
      <ContentPage
        eyebrow="Account"
        title={`Welcome, ${user.name.split(" ")[0]}.`}
        description="Your account is active. Orders, delivery details and your sign-in live in one place."
        meta={user.role === "admin" ? "Administrator" : "Customer"}
        aside={
          <>
            <p className="text-eyebrow text-muted-foreground">Signed in as</p>
            <p className="mt-3 text-sm font-medium text-ink">{user.email}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Member since{" "}
              {user.createdAt.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </p>
            <div className="mt-5">
              <SignOutButton />
            </div>
          </>
        }
      >
        <div>
          {initialNotice ? (
            <p
              role="status"
              className="mb-4 rounded-md border border-line bg-paper px-3 py-2.5 text-sm leading-relaxed text-ink"
            >
              {initialNotice}
            </p>
          ) : null}
          {initialError ? (
            <p
              role="alert"
              className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            >
              {initialError}
            </p>
          ) : null}

          {!accountEmailVerified(user) ? (
            <section className="mb-3 rounded-2xl border border-line bg-white p-4">
              <MailCheck className="size-4 text-stone" strokeWidth={1.6} />
              <h2 className="mt-3 text-sm font-medium text-ink">
                Verify your email
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Confirm this address so important account and order notices
                reach the right person. You can sign in while you wait, but some
                account features need verification.
              </p>
              <div className="mt-4 max-w-sm">
                <Link href="/verify-email" className={actionPill}>
                  Open verification page
                </Link>
                <ResendVerificationForm email={user.email} compact />
              </div>
            </section>
          ) : null}

        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Link
            href="/account/settings"
            className="focus-ring group flex flex-col rounded-2xl border border-line bg-white p-4 no-underline transition-colors hover:border-ink/20 hover:bg-paper sm:col-span-2"
          >
            <Settings2 className="size-4 text-stone" strokeWidth={1.6} />
            <span className="mt-3 text-sm font-medium text-ink">Settings</span>
            <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Manage your details, delivery address, and password.
            </span>
            <span className={`${actionPill} mt-4`}>
              Open settings
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </span>
          </Link>
          {user.role === "admin" ? (
            <Link
              href="/admin"
              className="focus-ring group flex flex-col rounded-2xl border border-line bg-white p-4 no-underline transition-colors hover:border-ink/20 hover:bg-paper sm:col-span-2"
            >
              <LayoutDashboard className="size-4 text-stone" strokeWidth={1.6} />
              <span className="mt-3 text-sm font-medium text-ink">Admin panel</span>
              <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Overview, catalog and registered customers.
              </span>
              <span className={`${actionPill} mt-4`}>
                Open panel
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </Link>
          ) : null}
          <Link
            href="/checkout"
            className="focus-ring group flex flex-col rounded-2xl border border-line bg-white p-4 no-underline transition-colors hover:border-ink/20 hover:bg-paper"
          >
            <Shield className="size-4 text-stone" strokeWidth={1.6} />
            <span className="mt-3 text-sm font-medium text-ink">Checkout</span>
            <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Review your cart and pay securely. Card or PayPal, whichever is
              available.
            </span>
            <span className={`${actionPill} mt-4`}>
              Continue
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </span>
          </Link>
          <Link
            href="/account/orders"
            className="focus-ring group flex flex-col rounded-2xl border border-line bg-white p-4 no-underline transition-colors hover:border-ink/20 hover:bg-paper"
          >
            <PackageSearch className="size-4 text-stone" strokeWidth={1.6} />
            <span className="mt-3 text-sm font-medium text-ink">Orders</span>
            <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Every order, with its status and tracking link.
            </span>
            <span className={`${actionPill} mt-4`}>
              View
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </span>
          </Link>
          <a
            href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Account support")}`}
            className="focus-ring group flex flex-col rounded-2xl border border-line bg-white p-4 no-underline transition-colors hover:border-ink/20 hover:bg-paper"
          >
            <Mail className="size-4 text-stone" strokeWidth={1.6} />
            <span className="mt-3 text-sm font-medium text-ink">Support</span>
            <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Email the studio for address changes, privacy requests or help.
            </span>
            <span className={`${actionPill} mt-4`}>
              Email
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </span>
          </a>
        </div>
      </ContentPage>
    );
  }

  return (
    <div className="flex min-h-[70svh] justify-center bg-white px-5 py-14 sm:py-20">
      {configured ? (
        <AccountAuthPanel
          next={nextPath}
          googleEnabled={googleEnabled}
          initialError={initialError}
          initialNotice={initialNotice}
        />
      ) : (
        <div className="w-full max-w-[400px] text-center text-sm leading-relaxed text-muted-foreground">
          <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.04em] text-ink">
            Accounts unavailable
          </h1>
          <p className="mt-3">
            The database connection is not configured. Sign-in and registration
            cannot run until it is set.
          </p>
        </div>
      )}
    </div>
  );
}
