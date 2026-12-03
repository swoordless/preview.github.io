"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  errorPanel,
  fieldError,
  fieldInput,
  fieldLabel,
  inlineLink,
  pageIntro,
  pageTitle,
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

export function ForgotPasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  async function submit(values: Values) {
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const { ok, payload } = await postJson("/api/auth/forgot-password", values);
      if (!ok) {
        setError(payload?.error ?? "Could not request a reset link. Please try again.");
        return;
      }
      setMessage(
        payload?.message ??
          "If an account exists for that address and has a password, we'll send a reset link shortly. If it doesn't arrive, check your spam folder or contact support.",
      );
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-[400px]">
      <header className="text-center">
        <h1 className={pageTitle}>Reset your password</h1>
        <p className={pageIntro}>
          Enter your email and we&apos;ll send a single-use link, valid for 30
          minutes.
        </p>
      </header>

      {error ? (
        <div role="alert" className={errorPanel}>
          {error}
        </div>
      ) : null}

      {message ? (
        <div role="status" className={statusPanel}>
          {message}
        </div>
      ) : null}

      {!message ? (
        <form
          className="mt-8 space-y-4"
          onSubmit={form.handleSubmit(submit)}
          noValidate
        >
          <div>
            <label htmlFor="forgot-email" className={fieldLabel}>
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="m@example.com"
              className={fieldInput}
              aria-invalid={form.formState.errors.email ? true : undefined}
              aria-describedby={
                form.formState.errors.email ? "forgot-email-error" : undefined
              }
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <p id="forgot-email-error" role="alert" className={fieldError}>
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <button type="submit" disabled={submitting} className={primaryAction}>
            {submitting ? "Sending link…" : "Send reset link"}
          </button>
        </form>
      ) : null}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/account" className={inlineLink}>
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
