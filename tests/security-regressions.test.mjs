import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

describe("admin access requires verified inbox ownership", () => {
  it("denies an unverified password account even when allowlisted as admin", async () => {
    const { canAccessAdmin } = await import("../src/lib/auth/verification-access.ts");

    assert.equal(
      canAccessAdmin({ role: "admin", hasPassword: true, emailVerifiedAt: null, oauthEmailVerified: false }),
      false,
    );
  });

  it("allows a verified password admin and a provider-verified OAuth admin", async () => {
    const { canAccessAdmin } = await import("../src/lib/auth/verification-access.ts");

    assert.equal(
      canAccessAdmin({ role: "admin", hasPassword: true, emailVerifiedAt: new Date(), oauthEmailVerified: false }),
      true,
    );
    assert.equal(
      canAccessAdmin({ role: "admin", hasPassword: false, emailVerifiedAt: null, oauthEmailVerified: true }),
      true,
    );
  });

  it("never grants admin access to a customer role", async () => {
    const { canAccessAdmin } = await import("../src/lib/auth/verification-access.ts");

    assert.equal(
      canAccessAdmin({ role: "customer", hasPassword: true, emailVerifiedAt: new Date(), oauthEmailVerified: false }),
      false,
    );
    assert.equal(
      canAccessAdmin({ role: "customer", hasPassword: false, emailVerifiedAt: null, oauthEmailVerified: true }),
      false,
    );
  });
});

describe("order object-level authorization", () => {
  it("accepts only the owning session user", async () => {
    const { isOrderOwner } = await import("../src/lib/orders/ownership.ts");

    assert.equal(isOrderOwner("user-1", "user-1"), true);
    assert.equal(isOrderOwner("user-1", { toString: () => "user-1" }), true);
    assert.equal(isOrderOwner("user-1", "user-2"), false);
  });

  it("fails closed when either side is missing", async () => {
    const { isOrderOwner } = await import("../src/lib/orders/ownership.ts");

    assert.equal(isOrderOwner(null, "user-1"), false);
    assert.equal(isOrderOwner(undefined, "user-1"), false);
    assert.equal(isOrderOwner("", "user-1"), false);
    assert.equal(isOrderOwner("user-1", null), false);
    assert.equal(isOrderOwner("user-1", undefined), false);
  });
});

describe("removed print providers", () => {
  it("keeps Gelato and Spreadconnect code, routes, and env vars absent", () => {
    const removedPaths = [
      "src/app/admin/gelato",
      "src/app/admin/spreadconnect",
      "src/app/api/admin/gelato",
      "src/app/api/admin/spreadconnect",
      "src/app/api/gelato",
      "src/components/admin/gelato-catalog-browser.tsx",
      "src/components/admin/spreadconnect-catalog-browser.tsx",
      "src/lib/gelato",
      "src/lib/spreadconnect",
    ];
    for (const relativePath of removedPaths) {
      assert.equal(
        existsSync(path.join(ROOT, relativePath)),
        false,
        `${relativePath} should stay deleted`,
      );
    }

    const forbidden = /\bGelato\b|\bSpreadconnect\b|\bSPOD\b|@\/lib\/(?:gelato|spreadconnect)|\/api\/(?:admin\/)?(?:gelato|spreadconnect)|GELATO_API_KEY|GELATO_WEBHOOK_SECRET|SPOD_API_KEY/i;
    const walk = (directory) =>
      readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) return walk(fullPath);
        return /\.(?:ts|tsx)$/.test(entry.name) ? [fullPath] : [];
      });

    const offenders = walk(path.join(ROOT, "src"))
      .filter((file) => forbidden.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(ROOT, file));
    assert.deepEqual(offenders, []);

    assert.doesNotMatch(
      readFileSync(path.join(ROOT, ".env.example"), "utf8"),
      /GELATO_|SPOD_API_KEY/i,
    );
  });

  it("preserves the Printify-only fulfillment path", () => {
    const fulfillment = readFileSync(
      path.join(ROOT, "src/lib/orders/fulfillment.ts"),
      "utf8",
    );
    assert.match(fulfillment, /createPrintifyOrder/);
    assert.match(fulfillment, /printify\?\.productId/);
    assert.match(fulfillment, /printify\?\.variantId/);
    assert.match(
      readFileSync(path.join(ROOT, ".env.example"), "utf8"),
      /PRINTIFY_API_TOKEN/,
    );
  });
});

describe("Printify publishing boundaries", () => {
  const walkSource = (directory) =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return walkSource(fullPath);
      return /\.(?:ts|tsx)$/.test(entry.name) ? [fullPath] : [];
    });

  it("keeps Printify credentials and webhook secrets out of browser code", () => {
    const browserRoots = [
      path.join(ROOT, "src/components"),
      path.join(ROOT, "src/app/(storefront)"),
    ];
    const forbidden = /PRINTIFY_API_TOKEN|PRINTIFY_WEBHOOK_SECRET|printifyToken\(|printifyWebhookSecret\(|Authorization:\s*`Bearer/i;
    const offenders = browserRoots
      .flatMap(walkSource)
      .filter((file) => forbidden.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(ROOT, file));

    assert.deepEqual(offenders, []);
  });

  it("unlocks custom stores on both publish outcomes and verifies webhook signatures", () => {
    const publishRoute = readFileSync(
      path.join(ROOT, "src/app/api/admin/printify/publish/route.ts"),
      "utf8",
    );
    const webhookRoute = readFileSync(
      path.join(ROOT, "src/app/api/webhooks/printify/route.ts"),
      "utf8",
    );

    assert.match(publishRoute, /markPrintifyPublishingSucceeded/);
    assert.match(publishRoute, /markPrintifyPublishingFailed/);
    assert.match(publishRoute, /isPrintifyConfigured/);
    assert.match(webhookRoute, /verifyPrintifyWebhookSignature/);
    assert.match(webhookRoute, /request\.text\(\)/);
    assert.match(webhookRoute, /recordPrintifyPublishStarted/);
  });

  it("documents every Printify and canonical site URL variable as a placeholder", () => {
    const example = readFileSync(path.join(ROOT, ".env.example"), "utf8");
    for (const name of [
      "PRINTIFY_API_TOKEN",
      "PRINTIFY_SHOP_ID",
      "PRINTIFY_WEBHOOK_SECRET",
      "PRINTIFY_API_BASE_URL",
      "NEXT_PUBLIC_SITE_URL",
    ]) {
      assert.match(example, new RegExp(`^${name}=`, "m"));
    }
    assert.match(example, /PRINTIFY_API_BASE_URL=https:\/\/api\.printify\.com\/v1/);
    assert.match(example, /NEXT_PUBLIC_SITE_URL=https:\/\/foldren\.store/);
  });

  it("does not silently disable webhook shop scoping for an invalid shop id", () => {
    const webhookRoute = readFileSync(
      path.join(ROOT, "src/app/api/webhooks/printify/route.ts"),
      "utf8",
    );
    assert.match(webhookRoute, /printifyShopIdNumber/);
    assert.doesNotMatch(webhookRoute, /Number\(printifyShopId\(\)\)/);
  });

  it("replaces the exact variant map instead of retaining stale device keys", () => {
    const repository = readFileSync(
      path.join(ROOT, "src/lib/catalog/repository.ts"),
      "utf8",
    );
    assert.match(repository, /set\["printify\.variantIds"\] = cleanVariantIds/);
    assert.doesNotMatch(repository, /set\[`printify\.variantIds\.\$\{key\}`\]/);
  });

  it("blocks admin edits and deletes only while a publish is actually in flight", () => {
    const productRoute = readFileSync(
      path.join(ROOT, "src/app/api/admin/products/[id]/route.ts"),
      "utf8",
    );
    assert.match(productRoute, /publishingStatus !== "publishing"/);
    assert.match(productRoute, /lastPublishAttemptAt/);
    assert.match(productRoute, /STALE_PUBLISH_MS/);
    assert.match(productRoute, /status: 409/);
  });

  it("reclaims stale or timestampless publish claims so a product can be retried", () => {
    const repository = readFileSync(
      path.join(ROOT, "src/lib/catalog/repository.ts"),
      "utf8",
    );
    assert.match(repository, /"printify\.lastPublishAttemptAt": \{ \$lte: staleBefore \}/);
    assert.match(repository, /"printify\.lastPublishAttemptAt": \{ \$exists: false \}/);
    assert.match(repository, /"printify\.lastPublishAttemptAt": null/);
  });
});
