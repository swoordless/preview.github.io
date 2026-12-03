"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { z } from "zod";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Newsletter signup.
 *
 * The consent checkbox is a real choice: unchecked by default, required for a
 * marketing subscription, and never bundled with anything else on the page. The
 * same rule is enforced server-side in `app/api/newsletter/route.ts`, because a
 * client-side checkbox proves nothing.
 */
const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "That email address is too long.")
    .email("Enter a valid email address."),
  consent: z
    .boolean()
    .refine((value) => value === true, {
      message:
        "Tick the box to confirm you want the newsletter. Without it we cannot add you.",
    }),
});

type NewsletterValues = z.infer<typeof newsletterSchema>;

type Status =
  | { type: "idle" }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

export function NewsletterForm({ className }: { className?: string }) {
  const [status, setStatus] = useState<Status>({ type: "idle" });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "", consent: false },
  });

  async function onSubmit(values: NewsletterValues) {
    setStatus({ type: "idle" });

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload: unknown = await response.json().catch(() => null);
      const message =
        payload && typeof payload === "object" && "error" in payload
          ? String((payload as { error: unknown }).error)
          : null;

      if (!response.ok) {
        setStatus({
          type: "error",
          message:
            message ??
            "We couldn't save your email right now. Please try again later.",
        });
        return;
      }

      setStatus({
        type: "success",
        message: "You're on the list. Look out for our next drop.",
      });
      reset();
    } catch {
      setStatus({
        type: "error",
        message: "Network error. Please check your connection and try again.",
      });
    }
  }

  if (status.type === "success") {
    return (
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-full bg-secondary px-4 py-3 text-sm text-ink",
          className,
        )}
        role="status"
      >
        <span className="flex size-5 items-center justify-center rounded-full bg-ink text-white">
          <Check className="size-3" strokeWidth={2.5} />
        </span>
        {status.message}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn("w-full", className)} noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "newsletter-error" : undefined}
            className={cn(
              "focus-ring h-12 w-full rounded-full border border-control bg-white px-5 text-sm text-ink placeholder:text-muted-foreground",
              errors.email && "border-destructive",
            )}
            {...register("email")}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="focus-ring inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {isSubmitting ? "Subscribing…" : "Subscribe"}
          {!isSubmitting ? <ArrowRight className="size-4" /> : null}
        </button>
      </div>

      {errors.email ? (
        <p id="newsletter-error" className="mt-2 pl-1 text-xs text-destructive" role="alert">
          {errors.email.message}
        </p>
      ) : null}

      <div className="mt-3 flex items-start gap-2.5">
        <input
          id="newsletter-consent"
          type="checkbox"
          aria-invalid={errors.consent ? true : undefined}
          aria-describedby={errors.consent ? "newsletter-consent-error" : undefined}
          className="mt-0.5 size-4 shrink-0 accent-[#1e1e1c]"
          {...register("consent")}
        />
        <label
          htmlFor="newsletter-consent"
          className="text-xs leading-relaxed text-muted-foreground"
        >
          I agree to receive occasional marketing emails from Foldren. I have read
          the{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">
            privacy policy
          </Link>
          . You can unsubscribe at any time.
        </label>
      </div>

      {errors.consent ? (
        <p
          id="newsletter-consent-error"
          className="mt-2 text-xs text-destructive"
          role="alert"
        >
          {errors.consent.message}
        </p>
      ) : null}

      {status.type === "error" ? (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {status.message}
        </p>
      ) : null}

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        One email a month, new designs and early access. Unsubscribe anytime.
      </p>
    </form>
  );
}
