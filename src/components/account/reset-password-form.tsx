"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
} from "./form-styles";
import { postJson } from "./post-json";

const schema = z
  .object({
    password: z.string().min(10, "Use at least 10 characters."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof schema>;

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function submit(values: Values) {
    setError(null);
    setSubmitting(true);
    try {
      const { ok, status, payload } = await postJson("/api/auth/reset-password", {
        token,
        password: values.password,
      });
      if (!ok) {
        if (status === 410) {
          setError("That reset link has expired. Request a new one.");
        } else if (status === 400) {
          setError("That reset link is invalid or has already been used.");
        } else {
          setError(payload?.error ?? "Could not change your password. Please try again.");
        }
        return;
      }
      router.push("/account?notice=password-reset");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="w-full max-w-[400px]">
        <header className="text-center">
          <h1 className={pageTitle}>Link incomplete</h1>
          <p className={pageIntro}>
            This reset link has no token. Request a fresh one to continue.
          </p>
        </header>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          <Link href="/account/forgot-password" className={inlineLink}>
            Request a reset link
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[400px]">
      <header className="text-center">
        <h1 className={pageTitle}>Choose a new password</h1>
        <p className={pageIntro}>
          Use at least 10 characters. This link works once and expires after 30
          minutes.
        </p>
      </header>

      {error ? (
        <div role="alert" className={errorPanel}>
          {error}
        </div>
      ) : null}

      <form
        className="mt-8 space-y-4"
        onSubmit={form.handleSubmit(submit)}
        noValidate
      >
        <div>
          <label htmlFor="reset-password" className={fieldLabel}>
            New password
          </label>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            className={fieldInput}
            aria-invalid={form.formState.errors.password ? true : undefined}
            aria-describedby={
              form.formState.errors.password ? "reset-password-error" : undefined
            }
            {...form.register("password")}
          />
          {form.formState.errors.password ? (
            <p id="reset-password-error" role="alert" className={fieldError}>
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="reset-confirm" className={fieldLabel}>
            Confirm password
          </label>
          <input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            className={fieldInput}
            aria-invalid={
              form.formState.errors.confirmPassword ? true : undefined
            }
            aria-describedby={
              form.formState.errors.confirmPassword
                ? "reset-confirm-error"
                : undefined
            }
            {...form.register("confirmPassword")}
          />
          {form.formState.errors.confirmPassword ? (
            <p id="reset-confirm-error" role="alert" className={fieldError}>
              {form.formState.errors.confirmPassword.message}
            </p>
          ) : null}
        </div>

        <button type="submit" disabled={submitting} className={primaryAction}>
          {submitting ? "Saving password…" : "Save new password"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link href="/account/forgot-password" className={inlineLink}>
          Request a new link
        </Link>
      </p>
    </div>
  );
}
