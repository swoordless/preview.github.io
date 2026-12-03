"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowRight } from "lucide-react";
import { z } from "zod";

import { safeNextPath } from "@/lib/auth/paths";

import {
  actionPill,
  errorPanel,
  fieldError,
  fieldInput,
  fieldLabel,
  inlineLink as inlineLinkStyle,
  primaryAction,
  statusPanel,
} from "./form-styles";
import { postJson } from "./post-json";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

/**
 * Registration collects nothing beyond what an account needs: a name to greet
 * you by, an email to sign in with, a password.
 *
 * Acceptance of the terms and privacy policy is required (an account cannot be
 * created without it) but is never pre-checked. Marketing is a separate,
 * optional checkbox so a transactional relationship can never be mistaken for
 * permission to send marketing email.
 */
const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter at least two characters.")
      .max(80, "That name is too long."),
    email: z
      .string()
      .trim()
      .min(1, "Enter your email address.")
      .email("Enter a valid email address."),
    password: z.string().min(10, "Use at least 10 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
    termsAccepted: z.boolean().refine((value) => value === true, {
      message: "Confirm that you accept the terms and privacy policy.",
    }),
    marketingConsent: z.boolean(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

type Mode = "login" | "register";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.45 14.97 0 12 0 7.7 0 3.99 2.47 2.18 6.07l2.85 2.22C6.71 6.68 9.14 4.75 12 4.75z"
      />
    </svg>
  );
}

export function AccountAuthPanel({
  next,
  googleEnabled,
  initialError,
  initialNotice,
}: {
  next?: string;
  googleEnabled: boolean;
  initialError?: string | null;
  initialNotice?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [serverError, setServerError] = useState<string | null>(
    initialError ?? null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [googleTerms, setGoogleTerms] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const nextPath = useMemo(() => safeNextPath(next), [next]);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      termsAccepted: false,
      marketingConsent: false,
    },
  });

  function switchMode(value: Mode) {
    setMode(value);
    setServerError(null);
  }

  function startGoogle() {
    if (!googleTerms || googleLoading) return;
    setServerError(null);
    setGoogleLoading(true);
    const params = new URLSearchParams({ terms: "1", next: nextPath });
    // A full page load is required: this hits a Route Handler that redirects to
    // Google, which client-side navigation cannot follow.
    window.location.href = new URL(
      `/api/auth/google/start?${params.toString()}`,
      window.location.origin,
    ).toString();
  }

  async function submitLogin(values: LoginValues) {
    setServerError(null);
    setSubmitting(true);
    try {
      const { ok, payload } = await postJson("/api/auth/login", {
        ...values,
        next: nextPath,
      });
      if (!ok) {
        setServerError(payload?.error ?? "Sign-in failed. Please try again.");
        return;
      }
      router.push(payload?.redirectTo ?? nextPath);
      router.refresh();
    } catch {
      setServerError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitRegister(values: RegisterValues) {
    setServerError(null);
    setSubmitting(true);
    try {
      const { ok, payload } = await postJson("/api/auth/register", {
        name: values.name,
        email: values.email,
        password: values.password,
        termsAccepted: values.termsAccepted,
        marketingConsent: values.marketingConsent,
        next: nextPath,
      });
      if (!ok) {
        setServerError(
          payload?.error ?? "Could not create your account. Please try again.",
        );
        return;
      }
      // Registration always creates the account. The server returns the
      // verification page with an honest delivery state and the destination.
      router.push(payload?.redirectTo ?? "/verify-email");
      router.refresh();
    } catch {
      setServerError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const input = fieldInput;
  const label = fieldLabel;
  const labelInline = "block text-xs leading-relaxed text-muted-foreground";
  const error = fieldError;
  const action = primaryAction;
  const inlineLink = inlineLinkStyle;
  const googleAction = actionPill;

  const socialOptions = (
    <div className="mt-7">
      <div className="my-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[0.6875rem] tracking-[0.12em] text-muted-foreground uppercase">
          Or continue with
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {googleEnabled ? (
        <div className="space-y-3">
          <label
            htmlFor="google-terms"
            className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground"
          >
            <input
              id="google-terms"
              type="checkbox"
              checked={googleTerms}
              onChange={(event) => setGoogleTerms(event.target.checked)}
              className="focus-ring mt-0.5 size-4 shrink-0 accent-ink"
            />
            <span>
              I accept the{" "}
              <Link href="/terms" className={inlineLink}>
                terms of sale
              </Link>{" "}
              and the{" "}
              <Link href="/privacy" className={inlineLink}>
                privacy policy
              </Link>
              .
            </span>
          </label>
          <button
            type="button"
            onClick={startGoogle}
            disabled={!googleTerms || googleLoading}
            className={googleAction}
          >
            <GoogleMark />
            <span aria-live="polite">
              {googleLoading ? "Redirecting to Google…" : "Continue with Google"}
            </span>
          </button>
        </div>
      ) : null}

      <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
        {googleEnabled
          ? "Meta and Apple sign-in are not connected yet."
          : "Google, Meta and Apple sign-in are not connected yet."}
      </p>
    </div>
  );

  return (
    <div className="w-full max-w-[400px]">
      {mode === "login" ? (
        <>
          <header className="text-center">
            <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.04em] text-ink">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Login to your Foldren account
            </p>
          </header>

          {serverError ? (
            <div
              role="alert"
              className={errorPanel}
            >
              {serverError}
            </div>
          ) : null}

          {initialNotice ? (
            <div
              role="status"
              className={statusPanel}
            >
              {initialNotice}
            </div>
          ) : null}

          <form
            className="mt-8 space-y-4"
            onSubmit={loginForm.handleSubmit(submitLogin)}
            noValidate
          >
            <div>
              <label htmlFor="login-email" className={label}>
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="m@example.com"
                className={input}
                aria-invalid={loginForm.formState.errors.email ? true : undefined}
                aria-describedby={
                  loginForm.formState.errors.email ? "login-email-error" : undefined
                }
                {...loginForm.register("email")}
              />
              {loginForm.formState.errors.email ? (
                <p id="login-email-error" className={error} role="alert">
                  {loginForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label htmlFor="login-password" className={labelInline}>
                  Password
                </label>
                <Link
                  href="/account/forgot-password"
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-ink hover:underline"
                >
                  Forgot your password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                className={input}
                aria-invalid={loginForm.formState.errors.password ? true : undefined}
                aria-describedby={
                  loginForm.formState.errors.password ? "login-password-error" : undefined
                }
                {...loginForm.register("password")}
              />
              {loginForm.formState.errors.password ? (
                <p id="login-password-error" className={error} role="alert">
                  {loginForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <button type="submit" disabled={submitting} className={`${action} mt-2`}>
              {submitting ? "Signing in…" : "Login"}
              {!submitting ? <ArrowRight className="size-4" /> : null}
            </button>
          </form>

          {socialOptions}

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={inlineLink}
            >
              Sign up
            </button>
          </p>
        </>
      ) : (
        <>
          <header className="text-center">
            <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.04em] text-ink">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign up to track orders and check out faster.
            </p>
          </header>

          {serverError ? (
            <div
              role="alert"
              className={errorPanel}
            >
              {serverError}
            </div>
          ) : null}

          {initialNotice ? (
            <div
              role="status"
              className={statusPanel}
            >
              {initialNotice}
            </div>
          ) : null}

          <form
            className="mt-8 space-y-4"
            onSubmit={registerForm.handleSubmit(submitRegister)}
            noValidate
          >
            <div>
              <label htmlFor="register-name" className={label}>
                Name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                className={input}
                aria-invalid={registerForm.formState.errors.name ? true : undefined}
                aria-describedby={
                  registerForm.formState.errors.name ? "register-name-error" : undefined
                }
                {...registerForm.register("name")}
              />
              {registerForm.formState.errors.name ? (
                <p id="register-name-error" className={error} role="alert">
                  {registerForm.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="register-email" className={label}>
                Email
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="m@example.com"
                className={input}
                aria-invalid={registerForm.formState.errors.email ? true : undefined}
                aria-describedby={
                  registerForm.formState.errors.email ? "register-email-error" : undefined
                }
                {...registerForm.register("email")}
              />
              {registerForm.formState.errors.email ? (
                <p id="register-email-error" className={error} role="alert">
                  {registerForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="register-password" className={label}>
                Password
              </label>
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                className={input}
                aria-invalid={registerForm.formState.errors.password ? true : undefined}
                aria-describedby={
                  registerForm.formState.errors.password
                    ? "register-password-hint register-password-error"
                    : "register-password-hint"
                }
                {...registerForm.register("password")}
              />
              <p id="register-password-hint" className="mt-1.5 text-xs text-muted-foreground">
                At least 10 characters.
              </p>
              {registerForm.formState.errors.password ? (
                <p id="register-password-error" className={error} role="alert">
                  {registerForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="register-confirm" className={label}>
                Confirm password
              </label>
              <input
                id="register-confirm"
                type="password"
                autoComplete="new-password"
                className={input}
                aria-invalid={
                  registerForm.formState.errors.confirmPassword ? true : undefined
                }
                aria-describedby={
                  registerForm.formState.errors.confirmPassword
                    ? "register-confirm-error"
                    : undefined
                }
                {...registerForm.register("confirmPassword")}
              />
              {registerForm.formState.errors.confirmPassword ? (
                <p id="register-confirm-error" className={error} role="alert">
                  {registerForm.formState.errors.confirmPassword.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-3 border-t border-line pt-4">
              <div className="flex items-start gap-2.5">
                <input
                  id="register-terms"
                  type="checkbox"
                  className="focus-ring mt-0.5 size-4 shrink-0 accent-ink"
                  aria-invalid={
                    registerForm.formState.errors.termsAccepted ? true : undefined
                  }
                  aria-describedby={
                    registerForm.formState.errors.termsAccepted
                      ? "register-terms-error"
                      : undefined
                  }
                  {...registerForm.register("termsAccepted")}
                />
                <label
                  htmlFor="register-terms"
                  className="text-xs leading-relaxed text-muted-foreground"
                >
                  I accept the{" "}
                  <Link href="/terms" className={inlineLink}>
                    terms of sale
                  </Link>{" "}
                  and have read the{" "}
                  <Link href="/privacy" className={inlineLink}>
                    privacy policy
                  </Link>
                  . <span className="text-ink">Required.</span>
                </label>
              </div>
              {registerForm.formState.errors.termsAccepted ? (
                <p id="register-terms-error" className={error} role="alert">
                  {registerForm.formState.errors.termsAccepted.message}
                </p>
              ) : null}

              <div className="flex items-start gap-2.5">
                <input
                  id="register-marketing"
                  type="checkbox"
                  className="focus-ring mt-0.5 size-4 shrink-0 accent-ink"
                  {...registerForm.register("marketingConsent")}
                />
                <label
                  htmlFor="register-marketing"
                  className="text-xs leading-relaxed text-muted-foreground"
                >
                  Email me new designs and studio notes. Optional — order and
                  account emails still arrive without this.
                </label>
              </div>
            </div>

            <button type="submit" disabled={submitting} className={`${action} mt-2`}>
              {submitting ? "Creating account…" : "Create account"}
              {!submitting ? <ArrowRight className="size-4" /> : null}
            </button>
          </form>

          {socialOptions}

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={inlineLink}
            >
              Login
            </button>
          </p>
        </>
      )}
    </div>
  );
}
