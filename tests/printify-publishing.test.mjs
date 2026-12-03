import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";

import { isStorefrontVisible } from "../src/lib/catalog/visibility.ts";
import {
  isPrivateAddress,
  readBoundedImageBody,
} from "../src/lib/printify/artwork.ts";
import { listProducts } from "../src/lib/printify/client.ts";
import {
  printifyApiBase,
  printifyShopIdNumber,
} from "../src/lib/printify/config.ts";
import { printifyErrorMessage } from "../src/lib/printify/errors.ts";
import {
  buildPrintifyProductData,
  buildPrintifyProductInput,
  processPrintifyPublishStarted,
  publishFoldrenProduct,
} from "../src/lib/printify/publish-service.ts";
import { verifyPrintifyWebhookSignature } from "../src/lib/printify/signature.ts";

describe("Printify webhook signature verification", () => {
  it("accepts the signature Printify generates from the raw body", () => {
    const body = '{"type":"product:publish:started"}';
    const secret = "webhook-secret";
    const digest = createHmac("sha256", secret).update(body).digest("hex");

    assert.equal(
      verifyPrintifyWebhookSignature(body, `sha256=${digest}`, secret),
      true,
    );
  });

  it("rejects a signature generated from a different body", () => {
    const secret = "webhook-secret";
    const digest = createHmac("sha256", secret)
      .update('{"type":"order:created"}')
      .digest("hex");

    assert.equal(
      verifyPrintifyWebhookSignature(
        '{"type":"product:publish:started"}',
        `sha256=${digest}`,
        secret,
      ),
      false,
    );
  });
});

describe("Printify product input", () => {
  it("maps a Foldren device and both finishes to enabled Printify variants", () => {
    const product = {
      slug: "terrazzo-sand",
      name: "Terrazzo Sand",
      description: "A warm terrazzo study.",
      category: "minimal",
      price: 3400,
      phoneModels: ["iphone-16-pro"],
    };
    const catalog = [
      {
        id: 113865,
        title: "iPhone 16 Pro / Glossy",
        options: { size: "iPhone 16 Pro", surface: "Glossy" },
        placeholders: [{ position: "front", decoration_method: "dye-sublimation", width: 1211, height: 2049 }],
      },
      {
        id: 113866,
        title: "iPhone 16 Pro / Matte",
        options: { size: "iPhone 16 Pro", surface: "Matte" },
        placeholders: [{ position: "front", decoration_method: "dye-sublimation", width: 1211, height: 2049 }],
      },
    ];

    assert.deepEqual(
      buildPrintifyProductInput(product, catalog, "uploaded-image-id"),
      {
        title: "Terrazzo Sand",
        description: "A warm terrazzo study.",
        blueprint_id: 371,
        print_provider_id: 99,
        variants: [
          {
            id: 113865,
            price: 3400,
            sku: "terrazzo-sand-iphone-16-pro-glossy",
            is_enabled: true,
            is_default: true,
          },
          {
            id: 113866,
            price: 3400,
            sku: "terrazzo-sand-iphone-16-pro-matte",
            is_enabled: true,
            is_default: false,
          },
        ],
        print_areas: [
          {
            variant_ids: [113865, 113866],
            placeholders: [
              {
                position: "front",
                images: [
                  { id: "uploaded-image-id", x: 0.5, y: 0.5, scale: 1, angle: 0 },
                ],
              },
            ],
          },
        ],
        tags: ["minimal"],
        visible: true,
      },
    );
  });

  it("keeps a distinct variant id for every device and finish", () => {
    const built = buildPrintifyProductData(
      {
        slug: "multi-device",
        name: "Multi Device",
        description: "Two devices.",
        category: "minimal",
        price: 3400,
        phoneModels: ["iphone-16-pro", "iphone-15"],
      },
      [
        { id: 1, options: { size: "iPhone 16 Pro", surface: "Glossy" } },
        { id: 2, options: { size: "iPhone 16 Pro", surface: "Matte" } },
        { id: 3, options: { size: "iPhone 15", surface: "Glossy" } },
        { id: 4, options: { size: "iPhone 15", surface: "Matte" } },
      ],
      "image-id",
    );

    assert.deepEqual(built.variantIds, {
      "iphone-16-pro:glossy": "1",
      "iphone-16-pro:matte": "2",
      "iphone-15:glossy": "3",
      "iphone-15:matte": "4",
    });
    assert.equal(built.input.variants.length, 4);
  });
});

describe("safe Printify error messages", () => {
  it("never echoes upstream response contents that may contain a credential", () => {
    const message = printifyErrorMessage({
      status: 400,
      payload: {
        message: "Unauthenticated with sk_live_secret_token",
        errors: { reason: "Bearer secret-token leaked in upstream body" },
      },
    });

    assert.doesNotMatch(message, /sk_live_secret_token|secret-token|Bearer/i);
    assert.match(message, /400/);
    assert.match(message, /reason/);
  });
});

describe("storefront publishing gate", () => {
  const base = {
    status: "active",
    printify: null,
  };

  it("keeps legacy products visible but hides products that are publishing or failed", () => {
    assert.equal(isStorefrontVisible(base), true);
    assert.equal(
      isStorefrontVisible({
        ...base,
        printify: { publishingStatus: "draft" },
      }),
      false,
    );
    assert.equal(
      isStorefrontVisible({
        ...base,
        printify: { publishingStatus: "publishing" },
      }),
      false,
    );
    assert.equal(
      isStorefrontVisible({
        ...base,
        printify: { publishingStatus: "failed" },
      }),
      false,
    );
    assert.equal(
      isStorefrontVisible({
        ...base,
        printify: { publishingStatus: "published" },
      }),
      true,
    );
  });

  it("never shows an archived product even when Printify publishing succeeded", () => {
    assert.equal(
      isStorefrontVisible({
        status: "archived",
        printify: { publishingStatus: "published" },
      }),
      false,
    );
  });
});

function makeProduct(overrides = {}) {
  return {
    id: "local-product-id",
    slug: "terrazzo-sand",
    name: "Terrazzo Sand",
    tagline: "A warm terrazzo study.",
    description: "A warm terrazzo study.",
    details: "A warm terrazzo study with a soft mineral texture.",
    category: "minimal",
    pattern: "terrazzo",
    price: 3400,
    colors: [],
    phoneModels: ["iphone-16-pro"],
    collections: {},
    rating: 0,
    reviewCount: 0,
    imageUrl: "https://images.example/artwork.png",
    printify: null,
    status: "draft",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const catalog = [
  {
    id: 113865,
    title: "iPhone 16 Pro / Glossy",
    options: { size: "iPhone 16 Pro", surface: "Glossy" },
    placeholders: [{ position: "front" }],
  },
  {
    id: 113866,
    title: "iPhone 16 Pro / Matte",
    options: { size: "iPhone 16 Pro", surface: "Matte" },
    placeholders: [{ position: "front" }],
  },
];

function makeDeps(overrides = {}) {
  const calls = [];
  const current = { product: makeProduct(overrides.product ?? {}) };
  const deps = {
    calls,
    current,
    getProduct: async () => current.product,
    claimPublish: async ({ attemptId }) => {
      calls.push(["claimPublish", attemptId]);
      return true;
    },
    saveProductPatch: async (_id, patch, attemptId) => {
      calls.push(["saveProductPatch", patch, attemptId]);
      current.product = {
        ...current.product,
        ...patch,
        printify: {
          ...(current.product.printify ?? {}),
          ...(patch.printify ?? {}),
        },
      };
      return current.product;
    },
    uploadArtwork: async (url) => {
      calls.push(["uploadArtwork", url]);
      return "printify-image-id";
    },
    listVariants: async () => {
      calls.push(["listVariants"]);
      return catalog;
    },
    findProductBySku: async (sku) => {
      calls.push(["findProductBySku", sku]);
      return null;
    },
    createPrintifyProduct: async (input) => {
      calls.push(["createPrintifyProduct", input]);
      return { id: "printify-product-id" };
    },
    updatePrintifyProduct: async (id, input) => {
      calls.push(["updatePrintifyProduct", id, input]);
    },
    publishPrintifyProduct: async (id, details) => {
      calls.push(["publishPrintifyProduct", id, details]);
    },
    markPublishingSucceeded: async (id, external) => {
      calls.push(["markPublishingSucceeded", id, external]);
    },
    markPublishingFailed: async (id, reason) => {
      calls.push(["markPublishingFailed", id, reason]);
    },
    newAttemptId: () => "test-attempt-id",
    now: () => new Date("2026-02-03T12:00:00.000Z"),
    siteUrl: () => "https://foldren.store",
    ...overrides.fakes,
  };
  return deps;
}

describe("Printify publish orchestration", () => {
  it("creates, publishes, records external references, and gates storefront visibility", async () => {
    const deps = makeDeps();

    const result = await publishFoldrenProduct("local-product-id", deps);

    assert.equal(result.status, "published");
    assert.equal(result.product.status, "active");
    assert.equal(result.product.printify.publishingStatus, "published");
    assert.equal(result.product.printify.productId, "printify-product-id");
    assert.equal(result.product.printify.external.id, "local-product-id");
    assert.equal(
      result.product.printify.external.handle,
      "https://foldren.store/products/terrazzo-sand",
    );
    assert.equal(
      deps.calls.find(([name]) => name === "uploadArtwork")?.[1],
      "https://images.example/artwork.png",
    );
    assert.equal(
      deps.calls.find(([name]) => name === "createPrintifyProduct")?.[1].variants.length,
      2,
    );
    assert.deepEqual(result.product.printify.variantIds, {
      "iphone-16-pro:glossy": "113865",
      "iphone-16-pro:matte": "113866",
    });
    assert.equal(
      deps.calls.every(
        ([name, , attemptId]) =>
          name !== "saveProductPatch" || attemptId === "test-attempt-id",
      ),
      true,
    );
    assert.deepEqual(
      deps.calls.find(([name]) => name === "publishPrintifyProduct")?.slice(2),
      [
        {
          title: true,
          description: true,
          images: true,
          variants: true,
          tags: true,
          keyFeatures: true,
          shipping_template: true,
        },
      ],
    );
  });

  it("reuses the existing image and product on retry and unlocks Printify after a failure", async () => {
    const deps = makeDeps({
      product: {
        printify: {
          productId: "existing-printify-id",
          imageId: "existing-image-id",
          imageSourceUrl: "https://images.example/artwork.png",
        },
      },
      fakes: {
        publishPrintifyProduct: async () => {
          deps.calls.push(["publishPrintifyProduct"]);
          throw { status: 409 };
        },
      },
    });

    await assert.rejects(
      publishFoldrenProduct("local-product-id", deps),
      /Printify is syncing this product/i,
    );

    assert.equal(
      deps.calls.some(([name]) => name === "uploadArtwork"),
      false,
    );
    assert.equal(
      deps.calls.some(([name]) => name === "createPrintifyProduct"),
      false,
    );
    assert.equal(
      deps.calls.find(([name]) => name === "updatePrintifyProduct")?.[1],
      "existing-printify-id",
    );
    assert.match(
      deps.calls.find(([name]) => name === "markPublishingFailed")?.[2],
      /409/,
    );
    assert.equal(deps.current.product.printify.publishingStatus, "failed");
    assert.equal(isStorefrontVisible(deps.current.product), false);
  });

  it("refuses a second concurrent publish claim before calling Printify", async () => {
    const deps = makeDeps({
      fakes: { claimPublish: async () => false },
    });

    await assert.rejects(
      publishFoldrenProduct("local-product-id", deps),
      /already being published/i,
    );

    assert.equal(
      deps.calls.some(([name]) => name === "createPrintifyProduct"),
      false,
    );
  });

  it("reconciles the local record when the final save fails after success was accepted", async () => {
    let patchCount = 0;
    const deps = makeDeps({
      fakes: {
        saveProductPatch: async (_id, patch, attemptId) => {
          deps.calls.push(["saveProductPatch", patch, attemptId]);
          patchCount += 1;
          if (patchCount === 2) throw new Error("local database unavailable");
          deps.current.product = {
            ...deps.current.product,
            ...patch,
            printify: {
              ...(deps.current.product.printify ?? {}),
              ...(patch.printify ?? {}),
            },
          };
          return deps.current.product;
        },
      },
    });

    const result = await publishFoldrenProduct("local-product-id", deps);

    assert.equal(result.status, "published");
    assert.equal(
      deps.calls.some(([name]) => name === "markPublishingFailed"),
      false,
    );
    assert.equal(
      deps.calls.some(([name]) => name === "markPublishingSucceeded"),
      true,
    );
    assert.equal(patchCount, 3);
    assert.equal(deps.current.product.printify.publishingStatus, "published");
    assert.equal(isStorefrontVisible(deps.current.product), true);
  });

  it("stays hidden but not failed if the post-success reconciler cannot save", async () => {
    const deps = makeDeps({
      fakes: {
        saveProductPatch: async (_id, patch, attemptId) => {
          deps.calls.push(["saveProductPatch", patch, attemptId]);
          if (patch.printify?.publishingStatus === "published") {
            throw new Error("local database unavailable");
          }
          deps.current.product = {
            ...deps.current.product,
            ...patch,
            printify: {
              ...(deps.current.product.printify ?? {}),
              ...(patch.printify ?? {}),
            },
          };
          return deps.current.product;
        },
      },
    });

    await assert.rejects(
      publishFoldrenProduct("local-product-id", deps),
      /temporarily unavailable/i,
    );

    assert.equal(
      deps.calls.some(([name]) => name === "markPublishingFailed"),
      false,
    );
    assert.equal(deps.current.product.printify.publishingStatus, "publishing");
    assert.equal(isStorefrontVisible(deps.current.product), false);
  });

  it("keeps the safe upstream reason in the thrown error", async () => {
    const deps = makeDeps({
      fakes: {
        publishPrintifyProduct: async () => {
          throw { status: 409 };
        },
      },
    });

    const error = await publishFoldrenProduct("local-product-id", deps).catch(
      (caught) => caught,
    );

    assert.match(error.message, /409/);
    assert.match(error.message, /syncing this product/i);
  });
});

describe("Printify publish started webhook", () => {
  it("records the event id once and moves the product to publishing", async () => {
    const state = {
      recorded: new Set(),
      product: makeProduct({
        printify: {
          productId: "printify-product-id",
          publishingStatus: "publishing",
        },
      }),
    };
    const deps = {
      findByPrintifyId: async () => state.product,
      markStarted: async ({ eventId }) => {
        if (state.recorded.has(eventId)) return false;
        state.recorded.add(eventId);
        state.product = {
          ...state.product,
          printify: {
            ...(state.product.printify ?? {}),
            publishingStatus: "publishing",
          },
        };
        return true;
      },
    };
    const event = {
      id: "event-1",
      type: "product:publish:started",
      resource: { id: "printify-product-id", type: "product", data: { shop_id: 29932772 } },
    };

    const first = await processPrintifyPublishStarted(event, deps, { shopId: 29932772 });
    const second = await processPrintifyPublishStarted(event, deps, { shopId: 29932772 });

    assert.equal(first.applied, true);
    assert.equal(second.applied, false);
    assert.equal(second.duplicate, true);
    assert.equal(state.product.printify.publishingStatus, "publishing");
  });

  it("ignores a late webhook after the product reached a terminal state", async () => {
    const result = await processPrintifyPublishStarted(
      {
        id: "event-late",
        type: "product:publish:started",
        resource: {
          id: "printify-product-id",
          data: { shop_id: 29932772 },
        },
      },
      {
        findByPrintifyId: async () =>
          makeProduct({
            printify: {
              productId: "printify-product-id",
              publishingStatus: "published",
            },
          }),
        markStarted: async () => {
          throw new Error("must not run");
        },
      },
      { shopId: 29932772 },
    );

    assert.equal(result.applied, false);
    assert.equal(result.ignored, "terminal");
  });

  it("ignores events from another shop", async () => {
    const result = await processPrintifyPublishStarted(
      {
        id: "event-2",
        type: "product:publish:started",
        resource: { id: "printify-product-id", data: { shop_id: 111 } },
      },
      { findByPrintifyId: async () => null, markStarted: async () => true },
      { shopId: 29932772 },
    );

    assert.equal(result.applied, false);
    assert.equal(result.ignored, "shop");
  });
});

describe("Printify client configuration", () => {
  const restoreEnv = (key, value) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };

  it("honors PRINTIFY_API_BASE_URL and strips trailing slashes", () => {
    const previous = process.env.PRINTIFY_API_BASE_URL;
    try {
      process.env.PRINTIFY_API_BASE_URL = "https://api.example.test/v1///";
      assert.equal(printifyApiBase(), "https://api.example.test/v1");
    } finally {
      restoreEnv("PRINTIFY_API_BASE_URL", previous);
    }
  });

  it("falls back to the documented API base for missing or non-http values", () => {
    const previous = process.env.PRINTIFY_API_BASE_URL;
    try {
      delete process.env.PRINTIFY_API_BASE_URL;
      assert.equal(printifyApiBase(), "https://api.printify.com/v1");
      process.env.PRINTIFY_API_BASE_URL = "ftp://api.example.test/v1";
      assert.equal(printifyApiBase(), "https://api.printify.com/v1");
    } finally {
      restoreEnv("PRINTIFY_API_BASE_URL", previous);
    }
  });

  it("rejects empty and malformed shop ids instead of coercing them to zero", () => {
    const previous = process.env.PRINTIFY_SHOP_ID;
    try {
      delete process.env.PRINTIFY_SHOP_ID;
      assert.equal(printifyShopIdNumber(), undefined);
      process.env.PRINTIFY_SHOP_ID = "";
      assert.equal(printifyShopIdNumber(), undefined);
      process.env.PRINTIFY_SHOP_ID = "abc";
      assert.equal(printifyShopIdNumber(), undefined);
      process.env.PRINTIFY_SHOP_ID = "29932772";
      assert.equal(printifyShopIdNumber(), 29932772);
    } finally {
      restoreEnv("PRINTIFY_SHOP_ID", previous);
    }
  });

  it("calls the configured base and numeric shop path with Bearer auth", async () => {
    const keys = [
      "PRINTIFY_API_TOKEN",
      "PRINTIFY_SHOP_ID",
      "PRINTIFY_API_BASE_URL",
    ];
    const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
    const originalFetch = globalThis.fetch;
    const requests = [];

    try {
      process.env.PRINTIFY_API_TOKEN = "unit-test-token";
      process.env.PRINTIFY_SHOP_ID = "29932772";
      process.env.PRINTIFY_API_BASE_URL = "https://api.example.test/v1";
      globalThis.fetch = async (input, init) => {
        requests.push({ url: String(input), headers: init?.headers });
        return new Response(JSON.stringify({ data: [], last_page: 1 }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      };

      const result = await listProducts();

      assert.deepEqual(result, { data: [], last_page: 1 });
      assert.equal(requests.length, 1);
      assert.equal(
        requests[0].url,
        "https://api.example.test/v1/shops/29932772/products.json?page=1&limit=50",
      );
      assert.equal(requests[0].headers.Authorization, "Bearer unit-test-token");
    } finally {
      globalThis.fetch = originalFetch;
      for (const key of keys) restoreEnv(key, previous[key]);
    }
  });
});

describe("Printify publish hardening", () => {
  it("ignores signed events that omit shop_id when a shop is configured", async () => {
    let marked = false;
    const result = await processPrintifyPublishStarted(
      {
        id: "event-no-shop",
        type: "product:publish:started",
        resource: { id: "printify-product-id", data: {} },
      },
      {
        findByPrintifyId: async () => makeProduct(),
        markStarted: async () => {
          marked = true;
          return true;
        },
      },
      { shopId: 29932772 },
    );

    assert.equal(result.applied, false);
    assert.equal(result.ignored, "shop");
    assert.equal(marked, false);
  });

  it("ignores non-string event ids without throwing", async () => {
    const result = await processPrintifyPublishStarted(
      {
        id: { value: "event-3" },
        type: "product:publish:started",
        resource: {
          id: "printify-product-id",
          data: { shop_id: 29932772 },
        },
      },
      {
        findByPrintifyId: async () => makeProduct(),
        markStarted: async () => true,
      },
      { shopId: 29932772 },
    );

    assert.equal(result.applied, false);
    assert.equal(result.ignored, "event-id");
  });

  it("stops before publish when the pre-publish save is rejected", async () => {
    let saveCount = 0;
    const deps = makeDeps({
      fakes: {
        saveProductPatch: async (_id, patch, attemptId) => {
          deps.calls.push(["saveProductPatch", patch, attemptId]);
          saveCount += 1;
          return saveCount === 1 ? null : deps.current.product;
        },
      },
    });

    await assert.rejects(publishFoldrenProduct("local-product-id", deps));

    assert.equal(saveCount, 2);
    const savedPatches = deps.calls
      .filter(([name]) => name === "saveProductPatch")
      .map(([, patch]) => patch);
    assert.equal(savedPatches[0].printify.publishingStatus, "publishing");
    assert.equal(savedPatches[1].printify.publishingStatus, "failed");
    assert.equal(
      deps.calls.some(([name]) => name === "publishPrintifyProduct"),
      false,
    );
    assert.equal(
      deps.calls.some(([name]) => name === "markPublishingFailed"),
      true,
    );
  });

  it("reuses a product found by SKU instead of creating a duplicate", async () => {
    const deps = makeDeps({
      fakes: {
        findProductBySku: async (sku) => {
          assert.equal(sku, "terrazzo-sand-iphone-16-pro-glossy");
          return "orphaned-printify-id";
        },
      },
    });

    const result = await publishFoldrenProduct("local-product-id", deps);

    assert.equal(result.printifyProductId, "orphaned-printify-id");
    assert.equal(
      deps.calls.some(([name]) => name === "createPrintifyProduct"),
      false,
    );
    assert.equal(
      deps.calls.find(([name]) => name === "updatePrintifyProduct")?.[1],
      "orphaned-printify-id",
    );
  });

  it("encodes product slugs in the external storefront handle", async () => {
    const deps = makeDeps({ product: { slug: "spring / summer" } });

    const result = await publishFoldrenProduct("local-product-id", deps);

    assert.equal(
      result.product.printify.external.handle,
      "https://foldren.store/products/spring%20%2F%20summer",
    );
  });

  it("fails before claiming a publish when the product is missing", async () => {
    const deps = makeDeps({ fakes: { getProduct: async () => null } });

    await assert.rejects(
      publishFoldrenProduct("local-product-id", deps),
      /Product not found/i,
    );
    assert.equal(
      deps.calls.some(([name]) => name === "claimPublish"),
      false,
    );
  });

  it("fails before claiming a publish when the product has no image", async () => {
    const deps = makeDeps({ product: { imageUrl: null } });

    await assert.rejects(
      publishFoldrenProduct("local-product-id", deps),
      /Add a product image/i,
    );
    assert.equal(
      deps.calls.some(([name]) => name === "claimPublish"),
      false,
    );
  });

  it("fails closed when no exact device and finish variants exist", async () => {
    const deps = makeDeps({ fakes: { listVariants: async () => [] } });

    await assert.rejects(
      publishFoldrenProduct("local-product-id", deps),
      /No supported Printify variants/i,
    );
    assert.equal(
      deps.calls.some(([name]) => name === "createPrintifyProduct"),
      false,
    );
    assert.equal(deps.current.product.printify.publishingStatus, "failed");
    assert.equal(isStorefrontVisible(deps.current.product), false);
  });

  it("maps invalid Printify credentials to a safe authorization error", async () => {
    const deps = makeDeps({
      fakes: {
        listVariants: async () => {
          throw { status: 401 };
        },
      },
    });

    const error = await publishFoldrenProduct("local-product-id", deps).catch(
      (caught) => caught,
    );

    assert.match(error.message, /authorization failed/i);
    assert.doesNotMatch(error.message, /token|Bearer/i);
    assert.equal(deps.current.product.printify.publishingStatus, "failed");
  });

  it("maps a Printify timeout to the generic unavailable message", async () => {
    const deps = makeDeps({
      fakes: {
        createPrintifyProduct: async () => {
          throw new Error("upstream connect timeout");
        },
      },
    });

    const error = await publishFoldrenProduct("local-product-id", deps).catch(
      (caught) => caught,
    );

    assert.match(error.message, /temporarily unavailable/i);
    assert.doesNotMatch(error.message, /connect timeout/i);
    assert.equal(
      deps.calls.some(([name]) => name === "publishPrintifyProduct"),
      false,
    );
  });

  it("does not report a failure callback after the success callback fails", async () => {
    const deps = makeDeps({
      fakes: {
        markPublishingSucceeded: async () => {
          throw { status: 500 };
        },
      },
    });

    await assert.rejects(publishFoldrenProduct("local-product-id", deps));

    assert.equal(
      deps.calls.some(([name]) => name === "markPublishingFailed"),
      false,
    );
    assert.equal(deps.current.product.printify.publishingStatus, "failed");
    assert.equal(
      deps.current.product.printify.publishingStatus === "published",
      false,
    );
    assert.equal(isStorefrontVisible(deps.current.product), false);
  });
});

describe("Printify artwork hardening", () => {
  it("blocks IPv6 tunnel addresses that can reach loopback", () => {
    assert.equal(isPrivateAddress("2002:7f00:1::"), true);
    assert.equal(isPrivateAddress("2001:0:5ef4:322f:842b:0:0:1"), true);
    assert.equal(isPrivateAddress("2606:4700:4700::1111"), false);
  });

  it("aborts an artwork download before buffering more than 10 MB", async () => {
    const response = new Response(
      new Uint8Array(10 * 1024 * 1024 + 1),
      { status: 200 },
    );

    await assert.rejects(readBoundedImageBody(response), /under 10 MB/i);
  });

  it("reads an artwork body within the 10 MB limit", async () => {
    const response = new Response(new Uint8Array([1, 2, 3]), { status: 200 });

    const bytes = await readBoundedImageBody(response);

    assert.deepEqual([...bytes], [1, 2, 3]);
  });
});
