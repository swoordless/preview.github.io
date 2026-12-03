"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Star } from "lucide-react";

import { formatDate } from "@/lib/format";
import type {
  ReviewSummary,
  ReviewView,
} from "@/lib/reviews/repository";
import { cn } from "@/lib/utils";

import { StarRating } from "./star-rating";

interface ReviewSectionProps {
  productId: string;
  productName: string;
  reviews: ReviewView[];
  summary: ReviewSummary;
  canReview: boolean;
  hasReviewed: boolean;
}

export function ReviewSection({
  productId,
  productName,
  reviews: initialReviews,
  summary: initialSummary,
  canReview,
  hasReviewed,
}: ReviewSectionProps) {
  const [reviews, setReviews] = useState(initialReviews);
  const [summary, setSummary] = useState(initialSummary);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationUrl, setVerificationUrl] = useState<string | null>(null);

  const showForm = canReview && !hasReviewed && !submitted;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setVerificationUrl(null);

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, rating, body }),
      });
      const payload = (await response.json()) as {
        review?: ReviewView;
        error?: string;
        redirectTo?: string;
      };

      if (response.status === 403 && payload.redirectTo) {
        setVerificationUrl(payload.redirectTo);
      }

      if (!response.ok || !payload.review) {
        throw new Error(payload.error ?? "Your review could not be saved.");
      }

      setReviews((current) => [payload.review!, ...current]);
      setSummary((current) => {
        const count = current.count + 1;
        return {
          count,
          average:
            Math.round((current.average * current.count + rating) / count * 10) /
            10,
        };
      });
      setBody("");
      setSubmitted(true);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Your review could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="border-t border-line bg-paper py-16 sm:py-20">
      <div className="container-page">
        <div className="mx-auto max-w-3xl">
          <p className="text-eyebrow text-muted-foreground">From customers</p>
          <h2 className="mt-3 font-serif text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.02em] text-ink">
            Reviews
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {summary.count > 0 ? (
              <>
                <StarRating rating={summary.average} reviewCount={summary.count} size="md" />
                <span className="text-sm text-muted-foreground">
                  Verified buyers of {productName}
                </span>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No reviews yet. Reviews open once a customer has bought this case.
              </p>
            )}
          </div>

          {showForm ? (
            <form
              onSubmit={submit}
              className="mt-8 rounded-[1.5rem] border border-line bg-card p-5 sm:p-6"
            >
              <p className="text-sm font-medium text-ink">Write a review</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Only visible after you have bought this case from us.
              </p>

              <fieldset className="mt-4">
                <legend className="sr-only">Your rating</legend>
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setRating(index + 1)}
                      aria-label={`${index + 1} star${index === 0 ? "" : "s"}`}
                      aria-pressed={rating === index + 1}
                      className="focus-ring flex size-10 items-center justify-center rounded-full transition-colors hover:bg-secondary"
                    >
                      <Star
                        className={cn(
                          "size-5",
                          index + 1 <= rating
                            ? "fill-ink text-ink"
                            : "text-stone",
                        )}
                        strokeWidth={1.5}
                      />
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="sr-only" htmlFor="review-body">
                Your review
              </label>
              <textarea
                id="review-body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={4}
                minLength={10}
                maxLength={1_500}
                required
                placeholder="How does it fit? How does it feel?"
                className="focus-ring mt-4 w-full rounded-xl border border-control bg-card px-4 py-3 text-sm text-ink placeholder:text-muted-foreground"
              />

              {error ? (
                <div role="alert" className="mt-3 text-sm text-destructive">
                  <p>{error}</p>
                  {verificationUrl ? (
                    <Link
                      href={verificationUrl}
                      className="focus-ring mt-1 rounded-sm underline underline-offset-4"
                    >
                      Verify your email address
                    </Link>
                  ) : null}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={pending || body.trim().length < 10}
                className="focus-ring mt-4 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pending ? "Posting…" : "Post review"}
              </button>
            </form>
          ) : hasReviewed || submitted ? (
            <p className="mt-8 rounded-xl border border-line px-4 py-3 text-sm text-muted-foreground">
              You have reviewed this case. Thank you.
            </p>
          ) : (
            <p className="mt-8 text-xs text-muted-foreground">
              Only signed-in customers who bought this case can leave a review.
            </p>
          )}

          {reviews.length > 0 ? (
            <ul className="mt-10 divide-y divide-line border-t border-line">
              {reviews.map((review) => (
                <li key={review.id} className="py-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StarRating
                      rating={review.rating}
                      showCount={false}
                      size="sm"
                    />
                    <span className="text-sm font-medium text-ink">
                      {review.authorName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 text-pretty text-sm leading-relaxed text-ink/80">
                    {review.body}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
