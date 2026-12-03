"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MailCheck, ShieldCheck } from "lucide-react";

import { siteConfig } from "@/lib/config/site";
import type { VerificationState } from "@/lib/auth/verification-access";

import { ResendVerificationForm } from "./resend-verification-form";
import {
  errorPanel,
  inlineLink,
  primaryAction,
  statusPanel,
} from "./form-styles";
import { postJson } from "./post-json";

type State = "pending" | "working" | VerificationState;

interface VerifyEmailFormProps {
  token: string | null;
  email?: string | null;
  delivery?: "sent" | "failed" | null;
  next?: string;
  initiallyVerified?: boolean;
}

function defaultMessage(state: State): string {
  switch (state) {
    case "verified":
      return "Your email address is confirmed. You can continue to your account.";
    case "already_verified":
      return "This link was already used. Your email address is confirmed.";
    case "expired":
      return "That verification link has expired. Request a new one.";
    case "invalid":
      return "That verification link is invalid. Request a new one.";
    default:
      return "We could not verify that link. Please try again.";
  }
}

function titleFor(state: State): string {
  switch (state) {
    case "verified":
      return "Your email has been verified";
    case "already_verified":
      return "This link was already used";
    case "expired":
      return "That link has expired";
    case "invalid":
      return "That link is invalid";
    case "failed":
      return "We couldn't verify your email";
    case "working":
      return "Checking your link…";
    default:
      return "Verify your email address";
  }
}

function descriptionFor(
  state: State,
  email: string | null | undefined,
  delivery: "sent" | "failed" | null | undefined,
): string {
  if (state === "verified") {
    return "You're all set. You can now use every account feature.";
  }
  if (state === "already_verified") {
    return "Your address is already confirmed. There is nothing else to do.";
  }
  if (state === "expired") {
    return "Request a new link below. Earlier links no longer work.";
  }
  if (state === "invalid") {
    return "The link may be incomplete or out of date. Request a fresh one below.";
  }
  if (state === "failed") {
    return "Something went wrong while checking the link. Try again or request a new one.";
  }
  if (state === "pending" && delivery === "failed") {
    return "We could not deliver the first email. Request a new link below.";
  }
  if (state === "pending" && email) {
    return `We sent a verification link to ${email}. Open it to confirm your address. Links expire in 24 hours and only the newest one works.`;
  }
  return "Enter your email address below and we'll send a fresh link. Only the newest link works.";
}

export function VerifyEmailForm({
  token,
  email,
  delivery = null,
  next = "/account",
  initiallyVerified = false,
}: VerifyEmailFormProps) {
  const [state, setState] = useState<State>(() => {
    if (token) return "working";
    if (initiallyVerified) return "verified";
    return "pending";
  });
  const [message, setMessage] = useState<string | null>(() =>
    !token && delivery === "failed"
      ? "The verification email could not be sent. You can request a new one below."
      : null,
  );
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;

    let active = true;
    void (async () => {
      try {
        const { ok, status, payload } = await postJson("/api/auth/verify-email", {
          token,
        });
        if (!active) return;

        const nextState: State =
          payload?.state ??
          (ok ? "verified" : status === 410 ? "expired" : "failed");
        setState(nextState);
        setMessage(payload?.message ?? payload?.error ?? defaultMessage(nextState));
      } catch {
        if (!active) return;
        setState("failed");
        setMessage("Network error. Please check your connection and try again.");
      }
    })();

    return () => {
      active = false;
    };
  }, [token]);

  const confirmed = state === "verified" || state === "already_verified";
  const errorMessage =
    state === "expired" ||
    state === "invalid" ||
    state === "failed" ||
    (state === "pending" && delivery === "failed");

  return (
    <section className="mx-auto w-full max-w-xl">
      <div className="motion-safe:animate-fade-in rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8">
        <div className="flex size-11 items-center justify-center rounded-full bg-paper text-ink">
          {confirmed ? (
            <ShieldCheck className="size-5" strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <MailCheck className="size-5" strokeWidth={1.6} aria-hidden="true" />
          )}
        </div>

        <p className="text-eyebrow mt-6 text-muted-foreground">
          Email verification
        </p>
        <h1 className="mt-3 text-balance text-3xl leading-tight font-medium tracking-[-0.04em] text-ink sm:text-4xl">
          {titleFor(state)}
        </h1>
        <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
          {descriptionFor(state, email, delivery)}
        </p>

        {message ? (
          <p
            role={errorMessage ? "alert" : "status"}
            className={errorMessage ? errorPanel : statusPanel}
          >
            {message}
          </p>
        ) : null}

        {state === "working" ? (
          <p role="status" className={statusPanel}>
            Checking your link…
          </p>
        ) : null}

        {confirmed ? (
          <div className="mt-8">
            <Link href={next} className={primaryAction}>
              Continue
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : state !== "working" ? (
          <div className="mt-8 rounded-2xl border border-line bg-paper p-5">
            <h2 className="text-sm font-medium text-ink">Request a new link</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              A new link replaces any earlier verification links.
            </p>
            <ResendVerificationForm email={email ?? undefined} />
          </div>
        ) : null}

        <div className="mt-8 space-y-2 border-t border-line pt-6 text-sm text-muted-foreground">
          <p>
            Wrong email address?{" "}
            <a
              className={inlineLink}
              href={`mailto:${siteConfig.supportEmail}?subject=Change%20my%20Foldren%20email`}
            >
              Contact the studio
            </a>{" "}
            to change it safely.
          </p>
          {confirmed ? null : (
            <p>
              <Link href="/account" className={inlineLink}>
                Back to sign in
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
