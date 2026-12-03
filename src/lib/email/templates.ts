import { siteConfig } from "../config/site";
import { emailConfig } from "./config";

/**
 * Server-rendered HTML email templates.
 *
 * Email clients vary wildly, so these use tables and inline styles only: no
 * external fonts, images, CSS files or dark-mode-only colours. Every value that
 * can originate outside this module is HTML-escaped before interpolation.
 */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

interface TemplateOptions {
  name: string;
  subject: string;
  eyebrow: string;
  heading: string;
  body: string;
  action?: { label: string; url: string };
  footnote?: string;
}

function render({ name, subject, eyebrow, heading, body, action, footnote }: TemplateOptions): EmailContent {
  const supportEmail = emailConfig().supportEmail;
  const safeName = escapeHtml(name);
  const safeHeading = escapeHtml(heading);
  const safeEyebrow = escapeHtml(eyebrow);
  const safeBody = body; // Composed here from escaped fragments only.
  const safeFootnote = footnote ? escapeHtml(footnote) : "";

  const button = action
    ? `
              <tr>
                <td style="padding:12px 0 0;">
                  <!--[if mso]>
                  <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${escapeHtml(action.url)}" style="height:44px;v-text-anchor:middle;width:210px;" arcsize="18%" strokecolor="#141311" fillcolor="#141311">
                    <w:anchorlock/>
                    <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${escapeHtml(action.label)}</center>
                  </v:roundrect>
                  <![endif]-->
                  <!--[if !mso]><!-->
                  <table role="presentation" cellpadding="0" cellspacing="0">
                    <tr>
                      <td bgcolor="#141311" style="border-radius:8px;background-color:#141311;">
                        <a href="${escapeHtml(action.url)}" style="display:inline-block;padding:13px 22px;color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;text-decoration:none;border-radius:8px;">${escapeHtml(action.label)}</a>
                      </td>
                    </tr>
                  </table>
                  <!--<![endif]-->
                </td>
              </tr>`
    : "";

  const note = safeFootnote
    ? `<p style="margin:20px 0 0;color:#6e6a62;font-family:Arial,sans-serif;font-size:12px;line-height:1.6;">${safeFootnote}</p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#f2efe8;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f2efe8;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e2ded4;border-radius:12px;">
            <tr>
              <td style="padding:32px 32px 24px;">
                <p style="margin:0 0 28px;color:#141311;font-family:Arial,sans-serif;font-size:19px;font-weight:bold;letter-spacing:-0.03em;">${escapeHtml(siteConfig.wordmark)}</p>
                <p style="margin:0;color:#6e6a62;font-family:Arial,sans-serif;font-size:11px;font-weight:bold;letter-spacing:0.12em;text-transform:uppercase;">${safeEyebrow}</p>
                <h1 style="margin:12px 0 0;color:#141311;font-family:Arial,sans-serif;font-size:26px;line-height:1.25;letter-spacing:-0.02em;">${safeHeading}</h1>
                <p style="margin:18px 0 0;color:#3d3a35;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;">Hi ${safeName},</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:12px 0 0;color:#3d3a35;font-family:Arial,sans-serif;font-size:15px;line-height:1.7;">${safeBody}</td></tr>${button}</table>
                ${note}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 28px;border-top:1px solid #e2ded4;color:#6e6a62;font-family:Arial,sans-serif;font-size:12px;line-height:1.6;">
                ${escapeHtml(siteConfig.legalName)} &middot; ${escapeHtml(siteConfig.tagline)}<br />
                <a href="mailto:${escapeHtml(supportEmail)}" style="color:#141311;text-decoration:underline;">${escapeHtml(supportEmail)}</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(emailLink("/privacy"))}" style="color:#141311;text-decoration:underline;">Privacy</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(emailLink("/terms"))}" style="color:#141311;text-decoration:underline;">Terms</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textParts = [
    `${siteConfig.wordmark} — ${eyebrow}`,
    heading,
    `Hi ${name},`,
    stripMarkup(body),
    action ? `${action.label}: ${action.url}` : "",
    footnote ?? "",
    `${siteConfig.legalName} — ${siteConfig.tagline}`,
    `Support: ${supportEmail}`,
  ].filter(Boolean);

  return { subject, html, text: textParts.join("\n\n") };
}

function emailLink(pathname: string): string {
  // Footer links are relative to the site origin. The email service replaces
  // this token with the configured APP_URL before sending.
  return `{{APP_URL}}${pathname}`;
}

function stripMarkup(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function paragraph(value: string): string {
  return `<p style="margin:0;">${escapeHtml(value)}</p>`;
}

export function welcomeEmail(name: string): EmailContent {
  return render({
    name,
    subject: "Welcome to Foldren",
    eyebrow: "Welcome",
    heading: "Your Foldren account is ready",
    body:
      paragraph("Thanks for creating an account. You can check out faster, keep your delivery details in one place, and follow every order with tracking.") +
      paragraph("Order and account emails always arrive — studio notes are only sent if you opted in."),
    action: { label: "Go to your account", url: "{{APP_URL}}/account" },
  });
}

export function verifyEmail(name: string, url: string, hours: number): EmailContent {
  return render({
    name,
    subject: "Verify your email address",
    eyebrow: "Email verification",
    heading: "Verify your email address",
    body:
      paragraph("Thanks for creating an account. Please confirm your email address to secure your account and get started.") +
      paragraph(`This link expires in ${hours} hours and can be used once. If you did not create this account, someone else may have used your email address. You can safely ignore this message.`),
    action: { label: "Verify Email Address", url },
    footnote: "If the button does not work, copy this link into your browser: " + url,
  });
}

export function passwordResetEmail(name: string, url: string, minutes: number): EmailContent {
  return render({
    name,
    subject: "Reset your Foldren password",
    eyebrow: "Account security",
    heading: "Reset your password",
    body:
      paragraph("We received a request to reset the password for your Foldren account. Choose a new password using the link below.") +
      paragraph(`The link expires in ${minutes} minutes and can be used once. If you did not ask for this, ignore the email — your password has not changed.`),
    action: { label: "Choose a new password", url },
    footnote: "If the button does not work, copy this link into your browser: " + url,
  });
}

export function passwordChangedEmail(name: string): EmailContent {
  return render({
    name,
    subject: "Your Foldren password was changed",
    eyebrow: "Account security",
    heading: "Your password was changed",
    body:
      paragraph("The password for your Foldren account has been changed. All existing sign-in sessions were ended.") +
      paragraph("If this was you, no further action is needed. If you did not do this, contact the studio straight away so we can help secure your account."),
    action: { label: "Review your account", url: "{{APP_URL}}/account" },
  });
}

export function newSignInEmail(name: string, when: string, userAgent: string): EmailContent {
  return render({
    name,
    subject: "New sign-in to your Foldren account",
    eyebrow: "Account security",
    heading: "New sign-in to your account",
    body:
      paragraph("A sign-in was completed from a browser we have not seen for this account.") +
      paragraph(`Time: ${when}`) +
      paragraph(`Browser: ${userAgent}`) +
      paragraph("If this was you, you can ignore this message. If it was not, change your password immediately — doing so signs out every session."),
    action: { label: "Change your password", url: "{{APP_URL}}/account" },
    footnote: "We never include passwords in email.",
  });
}

export function otpEmail(name: string, code: string, minutes: number): EmailContent {
  return render({
    name,
    subject: "Your Foldren verification code",
    eyebrow: "One-time code",
    heading: "Your verification code",
    body:
      paragraph("Use this one-time code to finish verifying your Foldren email address.") +
      paragraph(`Your code is ${code}.`) +
      paragraph(`It expires in ${minutes} minutes and can be used once. If you did not request it, you can safely ignore this message.`),
    footnote: "Foldren will never ask you to share this code by email or phone.",
  });
}

export function newsletterEmail(): EmailContent {
  return render({
    name: "there",
    subject: "Welcome to Foldren studio notes",
    eyebrow: "Newsletter",
    heading: "You are on the list",
    body:
      paragraph("Thanks for subscribing to Foldren studio notes.") +
      paragraph("You will hear about new designs, small drops and early access. No noise, no daily reminders."),
    action: { label: "Explore the shop", url: "{{APP_URL}}/shop" },
    footnote: "Every future newsletter email includes a way to unsubscribe.",
  });
}
