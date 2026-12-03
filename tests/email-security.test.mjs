import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";

const savedEnv = {
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  SUPPORT_EMAIL: process.env.SUPPORT_EMAIL,
  BUSINESS_EMAIL: process.env.BUSINESS_EMAIL,
  APP_URL: process.env.APP_URL,
  VERCEL: process.env.VERCEL,
};

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("single-use email tokens", () => {
  it("creates opaque, unpredictable tokens", async () => {
    const { createEmailToken } = await import("../src/lib/auth/tokens.ts");
    const a = createEmailToken();
    const b = createEmailToken();

    assert.notEqual(a, b);
    assert.match(a, /^[A-Za-z0-9_-]{43}$/);
    assert.doesNotMatch(a, /\+|\/|=/);
  });

  it("hashes tokens without storing or revealing the raw value", async () => {
    const { hashEmailToken } = await import("../src/lib/auth/tokens.ts");
    const raw = "raw-token-value-that-must-not-be-stored";
    const hash = hashEmailToken(raw);

    assert.equal(hash, hashEmailToken(raw));
    assert.notEqual(hash, raw);
    assert.match(hash, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(hash.includes(raw), false);
  });

  it("checks expiry explicitly and treats missing dates as expired", async () => {
    const { isExpired, tokenExpiry } = await import("../src/lib/auth/tokens.ts");

    assert.equal(isExpired(new Date(Date.now() - 1_000)), true);
    assert.equal(isExpired(new Date(Date.now() + 60_000)), false);
    assert.equal(isExpired(null), true);
    assert.equal(isExpired(undefined), true);
    assert.equal(tokenExpiry(60_000).getTime() > Date.now(), true);
  });
});

describe("auth request validation", () => {
  it("normalises email-only requests without changing the generic contract", async () => {
    const { emailRequestSchema } = await import("../src/lib/auth/validation.ts");
    const parsed = emailRequestSchema.parse({ email: "  Hello@Example.COM " });
    assert.equal(parsed.email, "hello@example.com");
    assert.equal(emailRequestSchema.safeParse({ email: "not-an-email" }).success, false);
    assert.equal(emailRequestSchema.safeParse({ email: "" }).success, false);
  });

  it("rejects short or malformed tokenized requests", async () => {
    const {
      verifyEmailSchema,
      passwordResetSchema,
      changePasswordSchema,
    } = await import("../src/lib/auth/validation.ts");
    const token = "a".repeat(43);

    assert.equal(verifyEmailSchema.safeParse({ token: "short" }).success, false);
    assert.equal(verifyEmailSchema.safeParse({ token: "x".repeat(500) }).success, false);
    assert.equal(verifyEmailSchema.safeParse({ token }).success, true);
    assert.equal(
      passwordResetSchema.safeParse({ token, password: "short" }).success,
      false,
    );
    assert.equal(
      passwordResetSchema.safeParse({ token, password: "long-enough-pass" })
        .success,
      true,
    );
    assert.equal(
      changePasswordSchema.safeParse({
        currentPassword: "old-pass",
        newPassword: "short",
      }).success,
      false,
    );
  });
});

describe("email configuration", () => {
  it("is disabled until both the key and a verified sender are set", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.APP_URL;

    const { emailConfig, isEmailConfigured, emailAppUrl } = await import(
      "../src/lib/email/config.ts"
    );

    assert.equal(isEmailConfigured(), false);
    assert.equal(emailConfig().apiKey, null);
    // Links still use the local/public origin; a missing API key only disables delivery.
    assert.ok(emailAppUrl("/account")?.endsWith("/account"));

    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "Foldren <notifications@foldren.store>";
    process.env.APP_URL = "https://foldren.studio/";

    const config = emailConfig();
    assert.equal(config.isConfigured, true);
    assert.equal(config.appUrl, "https://foldren.studio");
    assert.equal(
      emailAppUrl("/account/verify-email"),
      "https://foldren.studio/account/verify-email",
    );
  });

  it("uses the official Foldren mailboxes from one central place", async () => {
    delete process.env.SUPPORT_EMAIL;
    delete process.env.BUSINESS_EMAIL;

    const { emailConfig } = await import("../src/lib/email/config.ts");
    const { siteConfig } = await import("../src/lib/config/site.ts");
    const { businessConfig } = await import("../src/lib/config/business.ts");

    assert.equal(emailConfig().supportEmail, "contact@foldren.store");
    assert.equal(emailConfig().businessEmail, "studio@foldren.store");
    assert.equal(siteConfig.supportEmail, "contact@foldren.store");
    assert.equal(siteConfig.businessEmail, "studio@foldren.store");
    assert.equal(businessConfig.email, "studio@foldren.store");

    process.env.SUPPORT_EMAIL = "support@example.com";
    process.env.BUSINESS_EMAIL = "business@example.com";
    assert.equal(emailConfig().supportEmail, "support@example.com");
    assert.equal(emailConfig().businessEmail, "business@example.com");
  });

  it("refuses malformed public origins instead of emitting broken links", async () => {
    process.env.APP_URL = "not a url";
    const { emailAppUrl } = await import("../src/lib/email/config.ts");
    assert.equal(emailAppUrl("/account"), null);
  });

  it("returns an unconfigured result when no provider is available", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.APP_URL;

    const { deliverEmail } = await import("../src/lib/email/resend.ts");
    const result = await deliverEmail({
      to: "customer@example.com",
      subject: "Test",
      html: "<p>Test</p>",
      text: "Test",
    });

    assert.deepEqual(result, { ok: false, reason: "unconfigured" });
  });

  it("returns a safe failure when Resend rejects a request", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "Foldren <notifications@foldren.store>";
    process.env.APP_URL = "https://foldren.studio";

    const { deliverEmail } = await import("../src/lib/email/resend.ts");
    const logs = [];
    const original = console.error;
    console.error = (...args) => logs.push(args);

    try {
      const result = await deliverEmail(
        {
          to: "secret-customer@example.com",
          subject: "Verification token: abc123",
          html: "<p>secret body</p>",
          text: "secret body",
        },
        {
          emails: {
            send: async () => ({
              data: null,
              error: { name: "validation_error", statusCode: 400 },
            }),
          },
        },
      );

      assert.deepEqual(result, { ok: false, reason: "failed" });
      const serialized = JSON.stringify(logs);
      assert.equal(serialized.includes("secret-customer@example.com"), false);
      assert.equal(serialized.includes("secret body"), false);
      assert.equal(serialized.includes("re_test_key"), false);
      assert.equal(serialized.includes("rejected"), true);
      assert.equal(serialized.includes("validation_error"), false);
    } finally {
      console.error = original;
    }
  });

  it("normalizes domain verification failures without logging the raw message", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "Foldren <notifications@foldren.store>";
    process.env.APP_URL = "https://foldren.studio";

    const { deliverEmail } = await import("../src/lib/email/resend.ts");
    const logs = [];
    const original = console.error;
    console.error = (...args) => logs.push(args);

    try {
      const result = await deliverEmail(
        {
          to: "secret-customer@example.com",
          subject: "Reset",
          html: "<p>secret body</p>",
          text: "secret body",
        },
        {
          emails: {
            send: async () => ({
              data: null,
              error: {
                name: null,
                statusCode: 400,
                message:
                  "The associated domain with your API key is not verified. Please, create a new API key with full access or with a verified domain.",
              },
            }),
          },
        },
      );

      assert.deepEqual(result, { ok: false, reason: "failed" });
      const serialized = JSON.stringify(logs);
      assert.equal(serialized.includes("domain_not_verified"), true);
      assert.equal(serialized.includes("associated domain"), false);
      assert.equal(serialized.includes("secret-customer@example.com"), false);
      assert.equal(serialized.includes("re_test_key"), false);
    } finally {
      console.error = original;
    }
  });

  it("does not claim delivery in the forgot-password response", async () => {
    const source = readFileSync(
      new URL("../src/app/api/auth/forgot-password/route.ts", import.meta.url),
      "utf8",
    );

    assert.match(source, /isEmailConfigured\(\)/);
    assert.match(source, /delivery\.ok/);
    assert.doesNotMatch(source, /on its way/);
  });

  it("never logs provider error messages that could contain recipient data", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "Foldren <notifications@foldren.store>";
    process.env.APP_URL = "https://foldren.studio";

    const { deliverEmail } = await import("../src/lib/email/resend.ts");
    const logs = [];
    const original = console.error;
    console.error = (...args) => logs.push(args);

    try {
      const result = await deliverEmail(
        {
          to: "secret-customer@example.com",
          subject: "Reset",
          html: "<p>secret body</p>",
          text: "secret body",
        },
        {
          emails: {
            send: async () => {
              throw new Error("failed sending to secret-customer@example.com");
            },
          },
        },
      );

      assert.deepEqual(result, { ok: false, reason: "failed" });
      const serialized = JSON.stringify(logs);
      assert.equal(serialized.includes("secret-customer@example.com"), false);
      assert.equal(serialized.includes("failed sending to"), false);
      assert.equal(serialized.includes("request_failed"), true);
    } finally {
      console.error = original;
    }
  });
});

describe("email templates", () => {
  it("escapes names, links and footnotes before building HTML", async () => {
    const { verifyEmail } = await import("../src/lib/email/templates.ts");
    const name = '<img src=x onerror="alert(1)">';
    const url =
      'https://foldren.studio/verify-email?token=abc"onmouseover="alert(1)';

    const email = verifyEmail(name, url, 24);

    assert.equal(email.subject, "Verify your email address");
    assert.equal(email.html.includes("<img"), false);
    assert.equal(email.html.includes("&lt;img src=x"), true);
    assert.equal(email.html.includes("&quot;onmouseover=&quot;"), true);
    assert.equal(email.html.includes('onmouseover="alert(1)"'), false);
    assert.equal(email.text.includes("<p style"), false);
    assert.equal(email.text.includes("Verify your Foldren email"), false);
  });

  it("uses the official support address in every email footer", async () => {
    const {
      welcomeEmail,
      verifyEmail,
      passwordResetEmail,
      otpEmail,
      newsletterEmail,
    } = await import("../src/lib/email/templates.ts");

    for (const email of [
      welcomeEmail("Ada"),
      verifyEmail("Ada", "https://foldren.store/verify-email?token=t", 24),
      passwordResetEmail("Ada", "https://foldren.store/reset?token=t", 30),
      otpEmail("Ada", "123456", 10),
      newsletterEmail(),
    ]) {
      assert.ok(email.html.includes("mailto:contact@foldren.store"));
      assert.ok(email.text.includes("Support: contact@foldren.store"));
      assert.equal(email.html.includes("hello@foldren.studio"), false);
      assert.equal(email.html.includes("studio@foldren.store"), false);
    }
  });

  it("provides distinct OTP and newsletter template content", async () => {
    const { otpEmail, newsletterEmail } = await import(
      "../src/lib/email/templates.ts"
    );

    const otp = otpEmail("Ada", "123456", 10);
    assert.equal(otp.subject, "Your Foldren verification code");
    assert.ok(otp.html.includes("123456"));

    const newsletter = newsletterEmail();
    assert.equal(newsletter.subject, "Welcome to Foldren studio notes");
    assert.ok(newsletter.html.includes("Explore the shop"));
  });

  it("always produces a subject and a plain-text companion", async () => {
    const { welcomeEmail, passwordChangedEmail, newSignInEmail } =
      await import("../src/lib/email/templates.ts");

    for (const email of [
      welcomeEmail("Ada"),
      passwordChangedEmail("Ada"),
      newSignInEmail("Ada", "24 Nov 2026, 10:00 UTC", "Firefox/140"),
    ]) {
      assert.ok(email.subject.length > 0);
      assert.ok(email.html.includes("<!doctype html>"));
      assert.ok(email.text.includes("Foldren"));
    }
  });
});

describe("request rate limiting", () => {
  it("blocks requests after the configured limit and isolates other keys", async () => {
    const { rateLimit } = await import("../src/lib/security/rate-limit.ts");
    const key = `email-test-${Date.now()}-${Math.random()}`;
    const options = { limit: 2, windowMs: 60_000 };

    assert.equal(rateLimit(key, options).ok, true);
    assert.equal(rateLimit(key, options).ok, true);

    const blocked = rateLimit(key, options);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.remaining, 0);
    assert.ok(blocked.retryAfter > 0);

    assert.equal(rateLimit(`${key}-other`, options).ok, true);
  });

  it("derives the client key only from the active edge's trusted header", async () => {
    const { clientKey, tooManyRequests } = await import(
      "../src/lib/security/rate-limit.ts"
    );
    const request = new Request("https://foldren.studio/account", {
      headers: {
        "x-vercel-forwarded-for": "1.2.3.4, 5.6.7.8",
        "cf-connecting-ip": "7.7.7.7",
        "x-forwarded-for": "9.9.9.9",
        "x-real-ip": "8.8.8.8",
      },
    });

    process.env.VERCEL = "1";
    assert.equal(clientKey(request), "1.2.3.4");

    // Off Vercel the Vercel-named header is caller-controlled; Cloudflare's
    // edge-injected header wins instead.
    delete process.env.VERCEL;
    assert.equal(clientKey(request), "7.7.7.7");

    const response = tooManyRequests(42, "Slow down");
    assert.equal(response.status, 429);
    assert.equal(response.headers.get("Retry-After"), "42");
  });
});
