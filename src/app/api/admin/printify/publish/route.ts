import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import {
  claimProductPublish,
  getProductById,
  updateProductPrintifyState,
} from "@/lib/catalog/repository";
import { uploadArtworkFromUrl } from "@/lib/printify/artwork";
import {
  createPrintifyProduct,
  findPrintifyProductBySku,
  listBlueprintVariants,
  markPrintifyPublishingFailed,
  markPrintifyPublishingSucceeded,
  publishPrintifyProduct,
  updatePrintifyProduct,
} from "@/lib/printify/client";
import { isPrintifyConfigured } from "@/lib/printify/config";
import { printifyErrorMessage } from "@/lib/printify/errors";
import {
  PublishConflictError,
  PublishFailureError,
  PublishInputError,
  publishFoldrenProduct,
} from "@/lib/printify/publish-service";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function POST(request: Request) {
  await requireAdmin();

  if (!isPrintifyConfigured()) {
    return NextResponse.json(
      {
        error:
          "Printify is not configured. Add PRINTIFY_API_TOKEN and PRINTIFY_SHOP_ID.",
      },
      { status: 503, headers: NO_STORE },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body." },
      { status: 400, headers: NO_STORE },
    );
  }

  const productId =
    payload && typeof payload === "object" && "productId" in payload
      ? (payload as { productId?: unknown }).productId
      : null;
  const normalizedId = typeof productId === "string" ? productId.trim() : "";
  if (!/^[a-fA-F0-9]{24}$/.test(normalizedId)) {
    return NextResponse.json(
      { error: "A valid productId is required." },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const result = await publishFoldrenProduct(normalizedId, {
      getProduct: getProductById,
      claimPublish: claimProductPublish,
      saveProductPatch: updateProductPrintifyState,
      uploadArtwork: uploadArtworkFromUrl,
      listVariants: listBlueprintVariants,
      findProductBySku: findPrintifyProductBySku,
      createPrintifyProduct,
      updatePrintifyProduct,
      publishPrintifyProduct,
      markPublishingSucceeded: markPrintifyPublishingSucceeded,
      markPublishingFailed: markPrintifyPublishingFailed,
    });

    return NextResponse.json(
      {
        product: result.product,
        printifyProductId: result.printifyProductId,
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    const isSafeMessage =
      error instanceof PublishInputError || error instanceof PublishFailureError;
    const message = isSafeMessage
      ? (error as Error).message
      : printifyErrorMessage(error);
    const status =
      error instanceof PublishConflictError
        ? 409
        : error instanceof PublishInputError
          ? 400
          : 502;
    const product =
      (error as { product?: unknown }).product ??
      (await getProductById(normalizedId).catch(() => null));

    return NextResponse.json(
      { error: message, product },
      { status, headers: NO_STORE },
    );
  }
}
