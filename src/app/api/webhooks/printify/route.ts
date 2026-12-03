import { NextResponse } from "next/server";

import {
  getProductByPrintifyId,
  recordPrintifyPublishStarted,
} from "@/lib/catalog/repository";
import {
  printifyShopIdNumber,
  printifyWebhookSecret,
} from "@/lib/printify/config";
import {
  processPrintifyPublishStarted,
  type PrintifyPublishStartedEvent,
} from "@/lib/printify/publish-service";
import { verifyPrintifyWebhookSignature } from "@/lib/printify/signature";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Signed Printify product events.
 *
 * Printify retries non-2xx responses, so verification failures and unknown
 * events are still answered without throwing. Signature checking uses the raw
 * body because re-serializing JSON changes the bytes that were signed.
 */
export async function POST(request: Request) {
  const secret = printifyWebhookSecret();
  const configuredShopId = printifyShopIdNumber();
  if (!secret || !configuredShopId) {
    return NextResponse.json(
      { error: "Printify webhooks are not configured." },
      { status: 503, headers: NO_STORE },
    );
  }

  const signature = request.headers.get("x-pfy-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing x-pfy-signature." },
      { status: 400, headers: NO_STORE },
    );
  }

  const rawBody = await request.text();
  if (!verifyPrintifyWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json(
      { error: "Invalid signature." },
      { status: 400, headers: NO_STORE },
    );
  }

  let event: PrintifyPublishStartedEvent;
  try {
    event = JSON.parse(rawBody) as PrintifyPublishStartedEvent;
  } catch {
    return NextResponse.json(
      { received: true, ignored: "invalid-json" },
      { headers: NO_STORE },
    );
  }

  try {
    const result = await processPrintifyPublishStarted(
      event,
      {
        findByPrintifyId: getProductByPrintifyId,
        markStarted: recordPrintifyPublishStarted,
      },
      { shopId: configuredShopId },
    );

    return NextResponse.json({ received: true, ...result }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: "Webhook could not be processed." },
      { status: 500, headers: NO_STORE },
    );
  }
}
