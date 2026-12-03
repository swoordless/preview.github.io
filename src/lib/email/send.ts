import {
  EMAIL_VERIFICATION_TTL_HOURS,
  PASSWORD_RESET_TTL_MINUTES,
} from "@/lib/auth/tokens";
import { authLink, verificationLink } from "./links";
import {
  deliverEmail,
  type EmailCategory,
  type EmailDelivery,
} from "./resend";
import {
  newSignInEmail,
  newsletterEmail,
  otpEmail,
  passwordChangedEmail,
  passwordResetEmail,
  verifyEmail,
  welcomeEmail,
} from "./templates";

async function send(
  to: string,
  content: { subject: string; html: string; text: string },
  category: EmailCategory = "auth",
): Promise<EmailDelivery> {
  return deliverEmail({ to, ...content, category });
}

export function sendWelcomeEmail(to: string, name: string): Promise<EmailDelivery> {
  return send(to, welcomeEmail(name));
}

export async function sendVerificationEmail(
  to: string,
  name: string,
  token: string,
): Promise<EmailDelivery> {
  const url = verificationLink(token);
  if (!url) return { ok: false, reason: "unconfigured" };
  return send(to, verifyEmail(name, url, EMAIL_VERIFICATION_TTL_HOURS));
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  token: string,
): Promise<EmailDelivery> {
  const url = authLink("/account/reset-password", token);
  if (!url) return { ok: false, reason: "unconfigured" };
  return send(to, passwordResetEmail(name, url, PASSWORD_RESET_TTL_MINUTES));
}

export function sendPasswordChangedEmail(
  to: string,
  name: string,
): Promise<EmailDelivery> {
  return send(to, passwordChangedEmail(name));
}

export function sendNewSignInEmail({
  to,
  name,
  userAgent,
}: {
  to: string;
  name: string;
  userAgent: string | null;
}): Promise<EmailDelivery> {
  const when = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date());
  const browser = (userAgent ?? "Unknown browser")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 120);

  return send(
    to,
    newSignInEmail(name, `${when} UTC`, browser),
  );
}

/** Template helper for one-time verification codes. No OTP flow is wired yet. */
export function sendOtpEmail(
  to: string,
  name: string,
  code: string,
  minutes = 10,
): Promise<EmailDelivery> {
  return send(to, otpEmail(name, code, minutes));
}

/** Template helper for newsletter mail. Signup persistence is not wired yet. */
export function sendNewsletterEmail(to: string): Promise<EmailDelivery> {
  return send(to, newsletterEmail(), "marketing");
}
