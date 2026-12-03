import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import {
  isPrintifyConfigured,
  printifyWebhookSecret,
} from "@/lib/printify/config";
import { listProducts } from "@/lib/printify/client";
import { printifyErrorMessage } from "@/lib/printify/errors";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
  await requireAdmin();
  if (!isPrintifyConfigured()) {
    return NextResponse.json(
      { error: "Printify is not configured. Add PRINTIFY_API_TOKEN and PRINTIFY_SHOP_ID." },
      { status: 503, headers: NO_STORE },
    );
  }
  const url = new URL(request.url);
  const requested = Number(url.searchParams.get("page") ?? "1");
  const page = Number.isFinite(requested)
    ? Math.min(1000, Math.max(1, Math.trunc(requested)))
    : 1;

  try {
    const result = await listProducts(page, 50);
    return NextResponse.json(
      {
        ...result,
        webhookConfigured: Boolean(printifyWebhookSecret()),
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    return NextResponse.json(
      { error: printifyErrorMessage(error) },
      { status: 502, headers: NO_STORE },
    );
  }
}
