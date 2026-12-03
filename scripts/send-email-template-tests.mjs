import {
  EMAIL_VERIFICATION_TTL_HOURS,
  PASSWORD_RESET_TTL_MINUTES,
} from "../src/lib/auth/tokens.ts";
import { emailConfig } from "../src/lib/email/config.ts";
import { deliverEmail } from "../src/lib/email/resend.ts";
import {
  newsletterEmail,
  otpEmail,
  passwordResetEmail,
  verifyEmail,
} from "../src/lib/email/templates.ts";

/**
 * Sends branded template previews through the real Resend API.
 *
 * Usage:
 *   node --import ./tests/ts-register.mjs scripts/send-email-template-tests.mjs you@example.com
 *
 * Requires RESEND_API_KEY, EMAIL_FROM and APP_URL in the environment. Tokens
 * below are deliberately non-functional preview strings, never real secrets.
 */

const to = process.argv[2]?.trim();
if (!to) {
  console.error("Pass a recipient email address as the first argument.");
  process.exit(1);
}

const config = emailConfig();
if (!config.isConfigured || !config.apiKey) {
  console.error(
    "Email delivery is not configured. Set RESEND_API_KEY, EMAIL_FROM and APP_URL first.",
  );
  process.exit(1);
}

console.log(
  "Sending template previews with the configured sender and app URL.",
);

const previewToken = "template-preview-not-a-real-token";
const baseUrl = config.appUrl;
const messages = [
  {
    label: "password reset",
    category: "auth",
    content: passwordResetEmail(
      "Template test",
      `${baseUrl}/account/reset-password?token=${previewToken}`,
      PASSWORD_RESET_TTL_MINUTES,
    ),
  },
  {
    label: "verification link",
    category: "auth",
    content: verifyEmail(
      "Template test",
      `${baseUrl}/verify-email?token=${previewToken}`,
      EMAIL_VERIFICATION_TTL_HOURS,
    ),
  },
  {
    label: "otp email",
    category: "auth",
    content: otpEmail("Template test", "123456", 10),
  },
  {
    label: "newsletter",
    category: "marketing",
    content: newsletterEmail(),
  },
];

let failures = 0;
for (const message of messages) {
  const result = await deliverEmail({
    to,
    category: message.category,
    ...message.content,
  });

  if (result.ok) {
    console.log(`${message.label}: sent${result.id ? ` (${result.id})` : ""}`);
  } else {
    failures += 1;
    console.log(`${message.label}: ${result.reason}`);
  }
}

if (failures > 0) process.exitCode = 1;
