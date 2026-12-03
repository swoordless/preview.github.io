import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { Order } from "@/lib/db/models/order";
import { Review } from "@/lib/db/models/review";

export interface ReviewView {
  id: string;
  authorName: string;
  rating: number;
  body: string;
  createdAt: string;
}

export interface ReviewSummary {
  count: number;
  /** Rounded to one decimal; 0 when there are no reviews. */
  average: number;
}

/** A customer-facing problem, not a server fault. */
export class ReviewError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ReviewError";
  }
}

export async function listReviews(productId: string): Promise<ReviewView[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    await connectToDatabase();
    const docs = await Review.find({ productId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return docs.map((doc) => ({
      id: String(doc._id),
      authorName: doc.authorName,
      rating: doc.rating,
      body: doc.body,
      createdAt: doc.createdAt.toISOString(),
    }));
  } catch (error) {
    // A missing review list must not fail the page (or the build). The
    // product still renders; only the social proof is withheld.
    console.warn(
      "Reviews database unavailable; rendering no reviews.",
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

export async function reviewSummary(productId: string): Promise<ReviewSummary> {
  if (!isDatabaseConfigured()) return { count: 0, average: 0 };

  try {
    await connectToDatabase();
    const [result] = await Review.aggregate<{ count: number; average: number }>([
      { $match: { productId } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          average: { $avg: "$rating" },
        },
      },
    ]);

    if (!result) return { count: 0, average: 0 };
    return {
      count: result.count,
      average: Math.round(result.average * 10) / 10,
    };
  } catch (error) {
    console.warn(
      "Reviews database unavailable; rendering an empty summary.",
      error instanceof Error ? error.message : error,
    );
    return { count: 0, average: 0 };
  }
}

/**
 * Whether this signed-in customer may review the case: they need a paid order
 * that contains it, and they must not have reviewed it already. Both checks
 * run again in `createReview`, because the browser request can be replayed.
 */
export async function reviewEligibility(
  userId: string,
  productId: string,
): Promise<{ canReview: boolean; hasReviewed: boolean }> {
  if (!isDatabaseConfigured()) return { canReview: false, hasReviewed: false };

  await connectToDatabase();

  const [order, existing] = await Promise.all([
    Order.findOne({
      userId,
      status: "captured",
      "items.productId": productId,
    })
      .select({ _id: 1 })
      .lean(),
    Review.findOne({ userId, productId }).select({ _id: 1 }).lean(),
  ]);

  return { canReview: Boolean(order) && !existing, hasReviewed: Boolean(existing) };
}

export interface NewReviewInput {
  productId: string;
  productSlug: string;
  userId: string;
  authorName: string;
  rating: number;
  body: string;
}

export async function createReview(
  input: NewReviewInput,
): Promise<ReviewView> {
  if (!isDatabaseConfigured()) {
    throw new ReviewError("Reviews are not available right now.", 503);
  }

  await connectToDatabase();

  const order = await Order.findOne({
    userId: input.userId,
    status: "captured",
    "items.productId": input.productId,
  })
    .select({ _id: 1 })
    .lean();

  if (!order) {
    throw new ReviewError(
      "Reviews are only open to customers who have bought this case.",
      403,
    );
  }

  const existing = await Review.findOne({
    userId: input.userId,
    productId: input.productId,
  })
    .select({ _id: 1 })
    .lean();

  if (existing) {
    throw new ReviewError("You have already reviewed this case.", 409);
  }

  const doc = await Review.create({
    productId: input.productId,
    productSlug: input.productSlug,
    userId: input.userId,
    orderId: order._id,
    authorName: input.authorName,
    rating: input.rating,
    body: input.body,
  });

  return {
    id: String(doc._id),
    authorName: doc.authorName,
    rating: doc.rating,
    body: doc.body,
    createdAt: doc.createdAt.toISOString(),
  };
}

/** "Ada Lovelace" becomes "Ada L." — enough to be personal, not identifying. */
export function displayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Foldren customer";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
