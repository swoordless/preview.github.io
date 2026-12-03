import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { needsEmailVerification } from "@/lib/auth/verification-access";
import { getProductById } from "@/lib/catalog/repository";
import {
  clientKey,
  rateLimit,
  tooManyRequests,
} from "@/lib/security/rate-limit";
import { isSameOrigin } from "@/lib/security/request";
import {
  createReview,
  displayName,
  ReviewError,
} from "@/lib/reviews/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(10).max(1_500),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request did not come from the storefront." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to write a review." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const limit = rateLimit(`review:${clientKey(request)}:${user.id}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return tooManyRequests(limit.retryAfter, "Too many reviews. Please wait a little.");
  }

  if (needsEmailVerification(user)) {
    return NextResponse.json(
      {
        error: "Verify your email address to write a review.",
        redirectTo: "/verify-email",
        state: "verification_required",
      },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose a rating and write at least 10 characters." },
      { status: 400 },
    );
  }

  // Resolve the slug on the server: the browser only proves which product it
  // means, and the purchase check in createReview is the actual authority.
  const product = await getProductById(parsed.data.productId);
  if (!product) {
    return NextResponse.json({ error: "Case not found." }, { status: 404 });
  }

  try {
    const review = await createReview({
      productId: product.id,
      productSlug: product.slug,
      userId: user.id,
      authorName: displayName(user.name),
      rating: parsed.data.rating,
      body: parsed.data.body,
    });

    return NextResponse.json(
      { review },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof ReviewError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    console.error("[reviews] create failed", error);
    return NextResponse.json(
      { error: "Your review could not be saved. Please try again." },
      { status: 500 },
    );
  }
}
