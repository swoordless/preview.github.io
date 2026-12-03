import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Catalog products.
 *
 * Mirrors `src/lib/catalog/types.ts` so the storefront repository can swap
 * the demo catalog for these documents without changing any page or component.
 * Money is stored in cents (integer) to avoid floating point errors.
 */

const colorSchema = new Schema(
  {
    slug: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true },
    accentHex: { type: String, required: true, trim: true },
    pattern: { type: String },
    imageUrl: { type: String, trim: true },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    tagline: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    details: { type: String, required: true, trim: true, maxlength: 4000 },

    category: {
      type: String,
      required: true,
      enum: ["minimal", "art", "nature", "texture", "clear"],
    },
    pattern: {
      type: String,
      required: true,
      enum: [
        "terrazzo",
        "marble",
        "gradient",
        "botanical",
        "waves",
        "arcs",
        "grid",
        "checker",
        "ink",
        "sunset",
        "linen",
        "orbit",
      ],
    },

    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },

    colors: { type: [colorSchema], default: [] },
    phoneModels: { type: [String], default: [] },

    collections: {
      newArrival: { type: Boolean, default: false },
      bestSeller: { type: Boolean, default: false },
      featured: { type: Boolean, default: false },
    },

    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },

    imageUrl: { type: String, trim: true },

    printify: {
      productId: { type: String, default: null },
      variantId: { type: String, default: null },
      finishVariantIds: {
        glossy: { type: String, default: null },
        matte: { type: String, default: null },
      },
      // Keyed by `${modelId}:${finishSlug}` so multi-device products fulfill
      // with the exact variant the customer ordered.
      variantIds: { type: Map, of: String, default: undefined },
      publishAttemptId: { type: String, default: null },
      imageId: { type: String, default: null },
      imageSourceUrl: { type: String, default: null },
      publishingStatus: {
        type: String,
        enum: ["draft", "publishing", "published", "failed"],
        default: null,
      },
      external: {
        id: { type: String, default: null },
        handle: { type: String, default: null },
      },
      publishError: { type: String, default: null },
      publishedAt: { type: Date, default: null },
      lastPublishAttemptAt: { type: Date, default: null },
      webhookEventIds: { type: [String], default: [] },
    },

    status: {
      type: String,
      enum: ["draft", "active", "archived"],
      default: "draft",
    },
  },
  { timestamps: true },
);

productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ category: 1, status: 1 });
productSchema.index({ "printify.productId": 1 });

export type ProductDocument = InferSchemaType<typeof productSchema>;

export const Product: Model<ProductDocument> =
  (models.Product as Model<ProductDocument>) ??
  model<ProductDocument>("Product", productSchema);
