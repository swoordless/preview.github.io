"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  errorPanel,
  fieldError,
  fieldInput,
  fieldLabel,
  primaryAction,
  statusPanel,
} from "./form-styles";
import { postJson } from "./post-json";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address."),
});

type Values = z.infer<typeof schema>;

/** Signed-in users pass their own email; anonymous visitors enter one. */
export function ResendVerificationForm({
  email,
  compact = false,
}: {
  email?: string;
  compact?: boolean;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: email ?? "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(
      () => setCooldown((seconds) => Math.max(0, seconds - 1)),
      1_000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function submit(values: Values) {
    if (submitting || cooldown > 0) return;
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const { ok, payload } = await postJson("/api/auth/resend-verification", {
        email: email ?? values.email,
      });

      const retryAfter = payload?.retryAfter ?? (ok ? 60 : 0);
      if (retryAfter > 0) setCooldown(retryAfter);

      if (!ok) {
        setError(payload?.error ?? "Could not send the email. Please try again.");
        return;
      }
      setMessage(
        payload?.message ??
          "If that address has an account that needs verification, a new link is on its way.",
      );
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={compact ? "" : "mt-6"}>
      {message ? (
        <p role="status" className={compact ? "text-xs leading-relaxed text-ink" : statusPanel}>
          {message}
        </p>
      ) : null}
      {error ? (
        <div role="alert" className={errorPanel}>
          {error}
        </div>
      ) : null}
      <form onSubmit={form.handleSubmit(submit)} noValidate className="space-y-3">
        {email ? null : (
          <div>
            <label htmlFor="resend-email" className={fieldLabel}>
              Email
            </label>
            <input
              id="resend-email"
              type="email"
              autoComplete="email"
              placeholder="m@example.com"
              className={fieldInput}
              aria-invalid={form.formState.errors.email ? true : undefined}
              aria-describedby={
                form.formState.errors.email ? "resend-email-error" : undefined
              }
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <p id="resend-email-error" role="alert" className={fieldError}>
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>
        )}
        <button
          type="submit"
          disabled={submitting || cooldown > 0}
          className={primaryAction}
        >
          {submitting
            ? "Sending…"
            : cooldown > 0
              ? `Resend in ${cooldown}s`
              : "Send a new verification link"}
        </button>
        {cooldown > 0 ? (
          <p className="text-center text-xs leading-relaxed text-muted-foreground" aria-live="polite">
            A fresh link has been requested. Resending replaces earlier links.
          </p>
        ) : null}
      </form>
    </div>
  );
}
