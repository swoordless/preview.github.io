import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

/**
 * Registered customers and admins.
 *
 * `passwordHash` is excluded from queries by default. Sign-in explicitly asks
 * for it with `.select("+passwordHash")` so a stray `User.find()` can never
 * leak a hash into a page or an API response.
 *
 * `role` is stored for fast reads, but the source of truth for admin access is
 * the `ADMIN_EMAILS` environment allowlist (see `src/lib/auth/admin.ts`). The
 * stored role is refreshed on every sign-in.
 */

/**
 * Default delivery address saved in Settings.
 *
 * It is deliberately a subdocument without its own _id: there is one saved
 * address per customer, and checkout may still override it for a single order.
 */
const shippingAddressSchema = new Schema(
  {
    firstName: { type: String, trim: true, maxlength: 80, default: "" },
    lastName: { type: String, trim: true, maxlength: 80, default: "" },
    addressLine1: { type: String, trim: true, maxlength: 120, default: "" },
    addressLine2: { type: String, trim: true, maxlength: 120, default: "" },
    city: { type: String, trim: true, maxlength: 80, default: "" },
    state: { type: String, trim: true, maxlength: 80, default: "" },
    postCode: { type: String, trim: true, maxlength: 20, default: "" },
    country: { type: String, trim: true, maxlength: 2, default: "" },
    phone: { type: String, trim: true, maxlength: 32, default: "" },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    phone: { type: String, trim: true, maxlength: 32, default: "" },
    shippingAddress: { type: shippingAddressSchema, default: () => ({}) },
    passwordHash: {
      type: String,
      // Google accounts have no local password. Keeping this optional lets one
      // collection hold both account types without inventing a fake hash.
      required: false,
      select: false,
    },
    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
      required: true,
    },
    /**
     * Consent records for the account itself.
     *
     * The policy version is stored alongside the timestamp so we can tell which
     * text someone agreed to, and re-prompt if the terms change materially.
     * Marketing consent is separate and optional; it is never inferred from
     * account creation or from placing an order.
     */
    termsVersion: { type: String },
    termsAcceptedAt: { type: Date },
    marketingConsent: { type: Boolean, default: false },
    marketingConsentAt: { type: Date },
    /**
     * Social sign-in. A Google account is identified by Google's stable `sub`
     * value, never by email alone. Password-only accounts omit these fields.
     */
    oauthProvider: { type: String, enum: ["google"] },
    oauthProviderId: { type: String },
    oauthEmailVerified: { type: Boolean, default: false },
    oauthLinkedAt: { type: Date },
    /**
     * Email verification and password reset.
     *
     * Only SHA-256 hashes of single-use tokens are stored. Expiry dates are
     * ordinary Date fields: adding TTL (`expires: 0`) here would delete the whole
     * user document when a link expired, so expiry is always checked in code.
     */
    emailVerificationHash: { type: String, select: false },
    emailVerificationExpiresAt: { type: Date },
    emailVerifiedAt: { type: Date },
    /**
     * A hashed receipt of the last consumed or expired link. It is never a
     * usable token, but it lets a replayed link report "already verified" or
     * "expired" instead of the generic invalid state.
     */
    emailVerificationLastHash: { type: String, select: false },
    emailVerificationLastStatus: {
      type: String,
      enum: ["used", "expired"],
      select: false,
    },
    emailVerificationLastUsedAt: { type: Date },
    passwordResetHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true },
);

// Newest-first listing in the admin panel.
userSchema.index({ createdAt: -1 });

// Sparse so existing password-only accounts (which have neither field) are not
// indexed, while a Google account cannot be duplicated under a second email.
userSchema.index(
  { oauthProvider: 1, oauthProviderId: 1 },
  { unique: true, sparse: true },
);

// Sparse so accounts without a pending token are not indexed. These indexes
// also make it impossible for two accounts to hold the same random hash.
userSchema.index({ emailVerificationHash: 1 }, { unique: true, sparse: true });
userSchema.index({ emailVerificationLastHash: 1 }, { sparse: true });
userSchema.index({ passwordResetHash: 1 }, { unique: true, sparse: true });

export type UserDocument = InferSchemaType<typeof userSchema>;

export const User: Model<UserDocument> =
  (models.User as Model<UserDocument>) ??
  model<UserDocument>("User", userSchema);
