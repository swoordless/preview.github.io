import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

const savedEnv = {
  APP_URL: process.env.APP_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  SUPPORT_EMAIL: process.env.SUPPORT_EMAIL,
  BUSINESS_EMAIL: process.env.BUSINESS_EMAIL,
  VERCEL: process.env.VERCEL,
};

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("verification email contract", () => {
  it("uses the exact subject, heading, body and CTA copy", async () => {
    const { verifyEmail } = await import("../src/lib/email/templates.ts");
    const url = "https://foldren.store/verify-email?token=example-token";
    const email = verifyEmail("Ada", url, 24);

    assert.equal(email.subject, "Verify your email address");
    assert.ok(email.html.includes("Verify your email address"));
    assert.ok(
      email.html.includes(
        "Thanks for creating an account. Please confirm your email address to secure your account and get started.",
      ),
    );
    assert.ok(email.html.includes("Verify Email Address"));
    assert.match(email.html, /expires in 24 hours/i);
    assert.match(email.html, /someone else may have used your email address/i);
    assert.ok(email.text.includes(url));
    assert.equal(/@import|fonts\.googleapis|fonts\.gstatic/i.test(email.html), false);
  });

  it("keeps the email table narrow for Outlook and other desktop clients", async () => {
    const { verifyEmail } = await import("../src/lib/email/templates.ts");
    const email = verifyEmail("Ada", "https://foldren.store/verify-email?token=t", 24);

    assert.ok(email.html.includes('width="600"'));
    assert.ok(email.html.includes("<!--[if mso]>"));
  });

  it("builds canonical verification links from the public app origin", async () => {
    process.env.APP_URL = "https://foldren.store/";

    const { verificationLink } = await import("../src/lib/email/links.ts");
    const link = verificationLink("opaque-token");

    assert.equal(link, "https://foldren.store/verify-email?token=opaque-token");
  });
});

describe("verification eligibility", () => {
  it("gates unverified password accounts but leaves provider-verified users alone", async () => {
    const { needsEmailVerification } = await import(
      "../src/lib/auth/verification-access.ts"
    );

    assert.equal(needsEmailVerification({ hasPassword: true }), true);
    assert.equal(
      needsEmailVerification({ hasPassword: true, emailVerifiedAt: new Date() }),
      false,
    );
    assert.equal(
      needsEmailVerification({ hasPassword: true, oauthEmailVerified: true }),
      false,
    );
    assert.equal(needsEmailVerification({ hasPassword: false }), false);
  });

  it("maps token outcomes to distinct verification states", async () => {
    const { verificationStateForReason } = await import(
      "../src/lib/auth/verification-access.ts"
    );

    assert.equal(verificationStateForReason("verified"), "verified");
    assert.equal(verificationStateForReason("already_verified"), "already_verified");
    assert.equal(verificationStateForReason("expired"), "expired");
    assert.equal(verificationStateForReason("invalid"), "invalid");
    assert.equal(verificationStateForReason("error"), "failed");
  });
});

describe("redirect safety", () => {
  it("only accepts ordinary same-origin paths", async () => {
    const { safeNextPath } = await import("../src/lib/auth/paths.ts");

    assert.equal(safeNextPath("/account?tab=orders"), "/account?tab=orders");
    assert.equal(safeNextPath("/verify-email?sent=1"), "/verify-email?sent=1");
    assert.equal(safeNextPath(null), "/account");

    for (const unsafe of [
      "//evil.example",
      "/\\evil.example",
      "/\n/evil.example",
      "/\r/evil.example",
      "/\t/evil.example",
      "/\u0000/evil.example",
      "https://evil.example",
    ]) {
      assert.equal(safeNextPath(unsafe), "/account", `accepted ${JSON.stringify(unsafe)}`);
    }
  });
});

describe("rate-limit client identity", () => {
  it("trusts the Vercel header on Vercel and the Cloudflare header off Vercel", async () => {
    const { clientKey } = await import("../src/lib/security/rate-limit.ts");

    process.env.VERCEL = "1";
    assert.equal(
      clientKey(
        new Request("https://foldren.store", {
          headers: {
            "x-vercel-forwarded-for": "1.2.3.4",
            "cf-connecting-ip": "5.6.7.8",
          },
        }),
      ),
      "1.2.3.4",
    );

    delete process.env.VERCEL;
    assert.equal(
      clientKey(
        new Request("https://foldren.store", {
          headers: {
            "x-vercel-forwarded-for": "9.9.9.9",
            "cf-connecting-ip": "5.6.7.8",
          },
        }),
      ),
      "5.6.7.8",
    );
  });
});

describe("rate-limit responses", () => {
  it("exposes the retry delay in the JSON body as well as the header", async () => {
    const { tooManyRequests } = await import("../src/lib/security/rate-limit.ts");
    const response = tooManyRequests(42, "Slow down");
    const body = await response.json();

    assert.equal(response.status, 429);
    assert.equal(response.headers.get("Retry-After"), "42");
    assert.equal(body.retryAfter, 42);
    assert.equal(body.error, "Slow down");
  });
});
