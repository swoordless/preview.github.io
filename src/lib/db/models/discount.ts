import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

const discountSchema = new Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    type: {
      type: String,
      enum: ["percent", "fixed"],
      default: "percent",
      required: true,
    },
    value: { type: Number, required: true, min: 0 },
    minOrderCents: { type: Number, default: 0, min: 0 },
    maxUses: { type: Number, default: null },
    uses: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
    description: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true },
);

discountSchema.index({ active: 1, expiresAt: 1 });

export type DiscountDocument = InferSchemaType<typeof discountSchema>;

export const Discount: Model<DiscountDocument> =
  (models.Discount as Model<DiscountDocument>) ??
  model<DiscountDocument>("Discount", discountSchema);
