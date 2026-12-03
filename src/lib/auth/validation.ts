import { z } from "zod";

import { PASSWORD_MAX_LENGTH } from "./password";

/**
 * Shared request schemas.
 *
 * These run on the server. The client repeats the same rules only to give
 * faster feedback; the server never trusts the browser.
 */

const emailSchema = z
  .string({ error: "Enter your email address." })
  .trim()
  .min(1, "Enter your email address.")
  .max(254, "That email address is too long.")
  .pipe(z.email("Enter a valid email address."))
  .transform((value) => value.toLowerCase());

export const registerSchema = z.object({
  name: z
    .string({ error: "Enter your name." })
    .trim()
    .min(2, "Enter at least two characters.")
    .max(80, "That name is too long."),
  email: emailSchema,
  password: z
    .string({ error: "Choose a password." })
    .min(10, "Use at least 10 characters.")
    .max(PASSWORD_MAX_LENGTH, "That password is too long."),
  /**
   * Acceptance of the terms and privacy policy is a condition of having an
   * account, so it is required — but never pre-checked in the UI. The version
   * accepted is stored with the account.
   */
  termsAccepted: z
    .boolean({ error: "Confirm that you accept the terms." })
    .refine((value) => value === true, {
      message: "Confirm that you accept the terms and privacy policy.",
    }),
  /** Optional marketing opt-in, kept separate from the account itself. */
  marketingConsent: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: "Enter your password." })
    .min(1, "Enter your password.")
    .max(PASSWORD_MAX_LENGTH, "That password is too long."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** Email-only requests never reveal whether an address has an account. */
export const emailRequestSchema = z.object({ email: emailSchema });

const secureTokenSchema = z
  .string({ error: "This link is incomplete." })
  .trim()
  .min(20, "This link is invalid.")
  .max(200, "This link is invalid.");

export const verifyEmailSchema = z.object({ token: secureTokenSchema });

export const passwordResetSchema = z.object({
  token: secureTokenSchema,
  password: z
    .string({ error: "Choose a new password." })
    .min(10, "Use at least 10 characters.")
    .max(PASSWORD_MAX_LENGTH, "That password is too long."),
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ error: "Enter your current password." })
    .min(1, "Enter your current password.")
    .max(PASSWORD_MAX_LENGTH, "That password is too long."),
  newPassword: z
    .string({ error: "Choose a new password." })
    .min(10, "Use at least 10 characters.")
    .max(PASSWORD_MAX_LENGTH, "That password is too long."),
});

export type EmailRequestInput = z.infer<typeof emailRequestSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export function firstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the details and try again.";
}
