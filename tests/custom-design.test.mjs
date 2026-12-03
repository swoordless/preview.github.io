import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

process.env.AUTH_SECRET =
  "test-only-secret-with-at-least-thirty-two-characters";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

describe("custom design contracts", () => {
  it("accepts matching file metadata and rejects mismatches or oversized files", async () => {
    const { normalizeCustomDesignFile, CUSTOM_DESIGN_MAX_BYTES } = await import(
      "../src/lib/custom-design/validation.ts"
    );

    assert.deepEqual(
      normalizeCustomDesignFile({
        name: "art.PNG",
        type: "image/png",
        size: 10,
      }),
      { extension: "png", contentType: "image/png" },
    );
    assert.equal(
      normalizeCustomDesignFile({
        name: "art.png",
        type: "application/pdf",
        size: 10,
      }),
      null,
    );
    assert.equal(
      normalizeCustomDesignFile({
        name: "art.png",
        type: "image/png",
        size: CUSTOM_DESIGN_MAX_BYTES + 1,
      }),
      null,
    );
  });

  it("reduces a hostile filename to a safe display name", async () => {
    const { safeCustomDesignFilename } = await import(
      "../src/lib/custom-design/validation.ts"
    );
    const safe = safeCustomDesignFilename("../../a/b?c.png");

    assert.equal(safe, "b_c.png");
    assert.equal(safe.includes("/"), false);
    assert.equal(safe.includes("\\"), false);
  });

  it("detects real image and pdf bytes without trusting extensions", async () => {
    const { detectCustomDesignExtension } = await import(
      "../src/lib/custom-design/validation.ts"
    );

    assert.equal(
      detectCustomDesignExtension(
        Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
      "png",
    );
    assert.equal(
      detectCustomDesignExtension(
        Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d]),
      ),
      "pdf",
    );
    assert.equal(
      detectCustomDesignExtension(new TextEncoder().encode("<html></html>")),
      null,
    );
  });

  it("rejects bytes that disagree with the declared type", async () => {
    const { validateCustomDesignBytes } = await import(
      "../src/lib/custom-design/validation.ts"
    );
    const jpegBytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);

    assert.equal(
      validateCustomDesignBytes(jpegBytes, {
        extension: "png",
        contentType: "image/png",
      }),
      null,
    );
    assert.deepEqual(
      validateCustomDesignBytes(jpegBytes, {
        extension: "jpg",
        contentType: "image/jpeg",
      }),
      { extension: "jpg", contentType: "image/jpeg" },
    );
  });

  it("rejects executable svg content but keeps a plain illustration", async () => {
    const { sanitizeSvg } = await import(
      "../src/lib/custom-design/validation.ts"
    );

    assert.equal(
      sanitizeSvg(
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      ),
      null,
    );
    assert.equal(
      sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg" onload="x()"/>'),
      null,
    );
    const plain =
      '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>';
    assert.equal(sanitizeSvg(plain), plain);
  });

  it("round-trips a design token and rejects tampering or a foreign path", async () => {
    const { signDesignToken, verifyDesignToken } = await import(
      "../src/lib/custom-design/token.ts"
    );
    const payload = {
      pathname: "custom-design/11111111-1111-4111-8111-111111111111.png",
      contentType: "image/png",
      size: 1234,
      iat: Date.now(),
    };
    const token = signDesignToken(payload);

    assert.deepEqual(verifyDesignToken(token), payload);

    const parts = token.split(".");
    const last = parts[1];
    parts[1] =
      (last?.at(-1) === "A" ? last.slice(0, -1) + "B" : last?.slice(0, -1) + "A") ??
      "A";
    assert.equal(verifyDesignToken(parts.join(".")), null);
    assert.equal(
      verifyDesignToken(
        signDesignToken({ ...payload, pathname: "other/secret.png" }),
      ),
      null,
    );
  });

  it("structurally accepts only private custom-design references", async () => {
    const { isCustomDesignRef } = await import(
      "../src/lib/custom-design/types.ts"
    );
    const ref = {
      pathname: "custom-design/11111111-1111-4111-8111-111111111111.png",
      token: "signed.token",
      contentType: "image/png",
      size: 1234,
      filename: "art.png",
      extension: "png",
    };

    assert.equal(isCustomDesignRef(ref), true);
    assert.equal(
      isCustomDesignRef({ ...ref, pathname: "admin/secret.png" }),
      false,
    );
  });
});

describe("custom design routes", () => {
  it("presigns a private, size-constrained PUT without leaking provider credentials", () => {
    const source = read("src/app/api/custom-design/upload-url/route.ts");

    assert.match(source, /issueSignedToken/);
    assert.match(source, /presignUrl/);
    assert.match(source, /guard\(/);
    assert.match(source, /access:\s*"private"/);
    assert.match(source, /maximumSizeInBytes/);
    assert.match(source, /operations:\s*\["put"\]/);
    assert.doesNotMatch(source, /access:\s*"public"/);
    assert.doesNotMatch(source, /getDownloadUrl/);
    assert.doesNotMatch(source, /BLOB_READ_WRITE_TOKEN/);
  });

  it("verifies real bytes before issuing a token and deletes rejected blobs", () => {
    const source = read("src/app/api/custom-design/finalize/route.ts");

    assert.match(source, /guard\(/);
    assert.match(source, /validateCustomDesignBytes/);
    assert.match(source, /signDesignToken/);
    assert.match(source, /\bdel\(/);
    assert.match(source, /access:\s*"private"/);
    assert.match(source, /isCustomDesignRef|pathname/);
    assert.doesNotMatch(source, /access:\s*"public"/);
  });

  it("streams a verified private preview with no-store and no capability token in the URL", () => {
    const source = read("src/app/api/custom-design/preview/route.ts");

    assert.match(source, /guard\(/);
    assert.match(source, /verifyDesignToken/);
    assert.match(source, /access:\s*"private"/);
    assert.match(source, /Cache-Control["']?:\s*"no-store"/);
    assert.match(source, /X-Content-Type-Options["']?:\s*"nosniff"/);
    assert.doesNotMatch(source, /token=/);
    assert.doesNotMatch(source, /redirect\(/);
  });
});

describe("custom design cart lines", () => {
  function line() {
    return {
      productId: "product-1",
      slug: "quiet-terrazzo",
      name: "Quiet Terrazzo",
      pattern: "terrazzo",
      base: "#F1EADF",
      accent: "#B4694A",
      transparent: false,
      colorSlug: "default",
      colorName: "Default",
      finishSlug: "glossy",
      finishName: "Glossy",
      phoneModelId: "iphone-16",
      phoneModelName: "iPhone 16",
      unitPrice: 2999,
    };
  }

  function design(pathname) {
    return {
      pathname,
      token: "signed.token",
      contentType: "image/png",
      size: 1234,
      filename: "art.png",
      extension: "png",
    };
  }

  it("keeps four-part ids for ordinary lines and separates different artworks", async () => {
    const {
      createLineId,
      toCartLine,
    } = await import("../src/lib/cart/types.ts");

    assert.equal(createLineId("p", "c", "m", "glossy"), "p:c:m:glossy");

    const first = toCartLine({
      ...line(),
      design: design("custom-design/11111111-1111-4111-8111-111111111111.png"),
    });
    const second = toCartLine({
      ...line(),
      design: design("custom-design/22222222-2222-4222-8222-222222222222.png"),
    });

    assert.notEqual(first.id, second.id);
    assert.match(first.id, /:custom:custom-design\//);
  });

  it("merges identical designs but keeps distinct ones, and rejects forged references", async () => {
    const { normalizeCartLine, normalizeCartLines } = await import(
      "../src/lib/cart/types.ts"
    );
    const designA = design(
      "custom-design/11111111-1111-4111-8111-111111111111.png",
    );
    const designB = design(
      "custom-design/22222222-2222-4222-8222-222222222222.png",
    );

    const lines = normalizeCartLines([
      { ...line(), design: designA, quantity: 1 },
      { ...line(), design: designB, quantity: 1 },
      { ...line(), design: designA, quantity: 2 },
    ]);
    assert.equal(lines.length, 2);
    assert.equal(
      lines.find((entry) => entry.design?.pathname === designA.pathname)
        ?.quantity,
      3,
    );

    assert.equal(
      normalizeCartLine({ ...line(), design: { pathname: "admin/secret.png" } }),
      null,
    );
  });

  it("fetches previews by POST and keeps the token out of URLs", () => {
    const source = read("src/components/storefront/custom-design-thumbnail.tsx");

    assert.match(source, /fetch\("\/api\/custom-design\/preview"/);
    assert.match(source, /body:\s*JSON\.stringify\(\{\s*token/);
    assert.match(source, /URL\.createObjectURL/);
    assert.match(source, /URL\.revokeObjectURL/);
    assert.doesNotMatch(source, /fetch\("\/api\/custom-design\/preview\?/);
    assert.doesNotMatch(source, /token=\$\{/);
    assert.doesNotMatch(source, /\/custom-design\/preview\/\$\{/);
  });
});

describe("custom design checkout", () => {
  const pathname = "custom-design/11111111-1111-4111-8111-111111111111.png";

  function ref(token) {
    return {
      pathname,
      token,
      contentType: "image/png",
      size: 1234,
      filename: "art.png",
      extension: "png",
    };
  }

  it("accepts a signed design and rejects tampered or foreign references", async () => {
    const { signDesignToken } = await import("../src/lib/custom-design/token.ts");
    const { validateIncomingDesign, CheckoutValidationError } = await import(
      "../src/lib/custom-design/incoming.ts"
    );
    const token = signDesignToken({
      pathname,
      contentType: "image/png",
      size: 1234,
      iat: Date.now(),
    });

    assert.deepEqual(validateIncomingDesign(ref(token)), ref(token));
    const last = token.at(-1);
    const tampered = `${token.slice(0, -1)}${last === "A" ? "B" : "A"}`;
    assert.throws(
      () => validateIncomingDesign(ref(tampered)),
      CheckoutValidationError,
    );
    assert.throws(
      () => validateIncomingDesign({ ...ref(token), pathname: "admin/secret.png" }),
      CheckoutValidationError,
    );
    assert.equal(validateIncomingDesign(undefined), undefined);
  });

  it("carries the verified design through payment payloads and order storage", () => {
    const prepare = read("src/lib/orders/prepare-checkout.ts");
    const paypal = read("src/components/checkout/paypal-checkout.tsx");
    const stripe = read("src/components/checkout/stripe-checkout.tsx");
    const order = read("src/lib/db/models/order.ts");

    assert.match(prepare, /validateIncomingDesign\(rawLine\.design\)/);
    assert.match(prepare, /createLineId\([\s\S]*?item\.design\?\.pathname/);
    assert.match(paypal, /design: l\.design/);
    assert.match(stripe, /design: line\.design/);
    assert.match(order, /const customDesignSchema = new Schema\(/);
    for (const field of [
      "pathname",
      "token",
      "contentType",
      "size",
      "filename",
      "extension",
    ]) {
      assert.match(order, new RegExp(`${field}:\\s*\\{ type:`));
    }
    assert.match(order, /design:\s*\{\s*type:\s*customDesignSchema/);
  });

  it("skips Printify for custom artwork and badges it in order lists", () => {
    const fulfillment = read("src/lib/orders/fulfillment.ts");
    const admin = read("src/app/admin/orders/page.tsx");
    const account = read("src/app/(storefront)/account/orders/page.tsx");

    const manual = fulfillment.indexOf('"manual (custom artwork)"');
    const printify = fulfillment.indexOf("createPrintifyOrder(");
    assert.ok(manual >= 0);
    assert.ok(printify > manual);
    assert.match(fulfillment, /item\.design/);

    for (const source of [admin, account]) {
      assert.match(source, /Manual artwork/);
      assert.match(source, /item\.design/);
    }
  });
});

describe("custom design page", () => {
  it("exposes a dedicated route with the required metadata", () => {
    const page = read("src/app/(storefront)/custom-design/page.tsx");

    assert.match(page, /export const metadata/);
    assert.match(page, /title:\s*"Create your own design"/);
  });

  it("renders the exact upload, preview and continue copy", () => {
    const component = read("src/components/storefront/custom-design-page.tsx");

    for (const copy of [
      "Upload your design",
      "Upload your artwork to personalize your phone case.",
      "Choose file",
      "PNG, JPG, JPEG, SVG or PDF · up to 10MB",
      "Remove",
      "Replace",
      "Continue to checkout",
    ]) {
      assert.ok(component.includes(copy), `missing copy: ${copy}`);
    }
  });

  it("supports drag and drop, strict file types, and a gated cart handoff", () => {
    const component = read("src/components/storefront/custom-design-page.tsx");
    const route = read("src/app/(storefront)/custom-design/page.tsx");

    assert.match(component, /accept=\{CUSTOM_DESIGN_ACCEPT\}/);
    assert.match(component, /onDragOver=/);
    assert.match(component, /onDrop=/);
    assert.match(component, /type="file"/);
    assert.match(component, /disabled=\{!design \|\| !variantReady\}/);
    assert.match(component, /addItem\(\s*\{[\s\S]*?design[,}]/);
    assert.ok(!component.includes('id="custom-product"'));
    assert.ok(!component.includes('id="custom-color"'));
    assert.ok(!component.includes("product.phoneModels"));
    assert.match(component, /groupPhoneModelsByBrand\(\)/);
    assert.match(route, /getPhoneModel\(requestedPhoneModel\)/);
  });

  it("links from the product page and homepage and lists the route", () => {
    const product = read("src/components/storefront/product-detail.tsx");
    const home = read("src/app/(storefront)/page.tsx");
    const sitemap = read("src/app/sitemap.ts");

    assert.match(product, /\/custom-design\?product=[\s\S]*?Create your own design/);
    assert.match(home, /href:\s*"\/custom-design"/);
    assert.match(home, /label:\s*"Create your own"/);
    assert.match(sitemap, /path:\s*"\/custom-design"/);
  });
});

describe("custom design styles", () => {
  it("exposes four real customization options in a stable order", async () => {
    const { CUSTOM_DESIGN_STYLES } = await import(
      "../src/lib/custom-design/styles.ts"
    );

    assert.deepEqual(
      CUSTOM_DESIGN_STYLES.map((style) => style.id),
      ["your-photo", "your-artwork", "your-pattern", "your-design"],
    );
    assert.deepEqual(
      CUSTOM_DESIGN_STYLES.map((style) => style.title),
      ["Your Photo", "Your Artwork", "Your Pattern", "Your Design"],
    );
    assert.deepEqual(
      CUSTOM_DESIGN_STYLES.map((style) => style.sourceSlug),
      ["veined-stone", "arc-study-no-2", "chequer", "grid-paper"],
    );
  });

  it("accepts only known style ids and resolves their labels", async () => {
    const { getCustomDesignStyle, isCustomDesignStyleId } = await import(
      "../src/lib/custom-design/styles.ts"
    );

    assert.equal(isCustomDesignStyleId("your-artwork"), true);
    assert.equal(isCustomDesignStyleId("your-photo.png"), false);
    assert.equal(isCustomDesignStyleId(undefined), false);
    assert.equal(getCustomDesignStyle("your-pattern")?.title, "Your Pattern");
    assert.equal(getCustomDesignStyle("unknown"), undefined);
  });

  it("keeps the chosen option visible in the editor", () => {
    const route = read("src/app/(storefront)/custom-design/page.tsx");
    const editor = read("src/components/storefront/custom-design-page.tsx");

    assert.match(route, /initialStyleId/);
    assert.match(editor, /Starting with \{selectedStyle\.title\}/);
  });

  it("uses the New Arrivals heading pattern without style cards", () => {
    const home = read("src/app/(storefront)/page.tsx");
    const startMarker = "{/* ------------------------------------------------------ custom design */}";
    const endMarker = "{/* ------------------------------------------------------- device finder */}";
    const section = home.slice(
      home.indexOf(startMarker),
      home.indexOf(endMarker),
    );

    assert.match(section, /<SectionHeading[\s\S]*?index="06"/);
    assert.match(section, /eyebrow="DESIGN YOURS"/);
    assert.match(section, /title="Customize your own"/);
    assert.match(
      section,
      /Make it yours\. Upload your design and create a phone case that reflects your style\./,
    );
    assert.match(
      section,
      /label:\s*"Create your own"[\s\S]*?href:\s*"\/custom-design"/,
    );
    assert.ok(
      !/ProductCard|role="list"|grid-cols|aspect="square"/.test(section),
      "custom design section must not render style cards",
    );
    assert.ok(!home.includes("$39.99"), "homepage must not hardcode a conflicting price");
  });
});
