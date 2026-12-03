import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

const reviewSchema = new Schema(
  {
    productId: { type: String, required: true, index: true },
    productSlug: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    /** The paid order that proves the reviewer bought this case. */
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    /** Public display name, already reduced to "First L." before saving. */
    authorName: { type: String, required: true, trim: true, maxlength: 60 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, required: true, trim: true, maxlength: 1_500 },
  },
  { timestamps: true },
);

reviewSchema.index({ productId: 1, createdAt: -1 });
// One review per case per order, so the unique index is the duplicate guard.
reviewSchema.index({ orderId: 1, productId: 1 }, { unique: true });

export type ReviewDocument = InferSchemaType<typeof reviewSchema>;

export const Review: Model<ReviewDocument> =
  (models.Review as Model<ReviewDocument>) ??
  model<ReviewDocument>("Review", reviewSchema);
