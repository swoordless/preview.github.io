import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

const customDesignSchema = new Schema(
  {
    pathname: { type: String, required: true },
    token: { type: String, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    filename: { type: String, required: true },
    extension: { type: String, required: true },
  },
  { _id: false },
);

const orderItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    colorSlug: { type: String, required: true },
    colorName: { type: String, required: true },
    // Orders placed before finishes existed are Glossy. Defaults keep legacy
    // documents saveable without a data migration.
    finishSlug: { type: String, default: "glossy" },
    finishName: { type: String, default: "Glossy" },
    phoneModelId: { type: String, required: true },
    phoneModelName: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    design: { type: customDesignSchema },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    /** How the order was paid. Older orders predate this field: PayPal. */
    paymentProvider: {
      type: String,
      enum: ["paypal", "stripe"],
      default: "paypal",
    },
    /** Provider-side id of the payment (PayPal order id or Stripe PaymentIntent id). */
    paymentReference: { type: String, index: true },
    /**
     * One id field per provider. Both are unique but sparse, so a paid order
     * can only ever be attached to one Stripe intent / one PayPal order, and
     * orders that used the other provider do not collide on `null`.
     */
    paypalOrderId: { type: String, unique: true, sparse: true },
    paypalCaptureId: { type: String },
    stripePaymentIntentId: { type: String, unique: true, sparse: true },
    status: {
      type: String,
      enum: ["created", "approved", "captured", "failed", "refunded"],
      default: "created",
    },
    /** Why the last payment attempt failed, for the admin screen. */
    paymentError: { type: String },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    shipping: { type: Number, required: true, min: 0 },
    /** Reduction from a discount code, in cents. */
    discount: { type: Number, default: 0, min: 0 },
    discountCode: { type: String },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },
    shippingMethodId: { type: String, default: "standard" },
    /** Destination pricing group the shipping charge came from. */
    shippingRegion: { type: String },
    /** Units in the parcel; shipping is priced on this count. */
    shippingItemCount: { type: Number },
    payerEmail: { type: String },
    payerName: { type: String },
    shippingAddress: {
      firstName: { type: String },
      lastName: { type: String },
      addressLine1: { type: String },
      addressLine2: { type: String },
      city: { type: String },
      state: { type: String },
      postCode: { type: String },
      country: { type: String },
      email: { type: String },
      phone: { type: String },
      companyName: { type: String },
    },
    // Legacy field names, retained as provider-neutral fulfillment tracking.
    // Existing orders rely on them; new integrations must not add provider-specific fields.
    gelatoOrderId: { type: String, index: true },
    gelatoStatus: { type: String },
    trackingCode: { type: String },
    trackingUrl: { type: String },
  },
  { timestamps: true },
);

orderSchema.index({ userId: 1, createdAt: -1 });

export type OrderDocument = InferSchemaType<typeof orderSchema>;

export const Order: Model<OrderDocument> =
  (models.Order as Model<OrderDocument>) ?? model<OrderDocument>("Order", orderSchema);
