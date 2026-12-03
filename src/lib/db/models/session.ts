import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

/**
 * Server-side sessions.
 *
 * The browser only ever holds an opaque random token in an httpOnly cookie.
 * The database stores a SHA-256 hash of that token, so a database leak cannot
 * be replayed as a live session. A TTL index removes expired rows; reads still
 * check `expiresAt` so a session can never outlive its deadline even if the
 * TTL monitor is late.
 */

const sessionSchema = new Schema(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      expires: 0,
    },
    userAgent: {
      type: String,
      maxlength: 300,
    },
  },
  { timestamps: true },
);

export type SessionDocument = InferSchemaType<typeof sessionSchema>;

export const Session: Model<SessionDocument> =
  (models.Session as Model<SessionDocument>) ??
  model<SessionDocument>("Session", sessionSchema);
