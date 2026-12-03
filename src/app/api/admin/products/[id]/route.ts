import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import {
  deleteProduct,
  getProductById,
  updateProduct,
} from "@/lib/catalog/repository";
import type { ProductInput } from "@/lib/catalog/repository";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const STALE_PUBLISH_MS = 60 * 60 * 1000;

function publishInFlight(
  product: {
    printify?: {
      publishingStatus?: string | null;
      lastPublishAttemptAt?: string | null;
    } | null;
  } | null,
) {
  if (product?.printify?.publishingStatus !== "publishing") return null;

  const startedAt = product.printify.lastPublishAttemptAt;
  const startedMs = startedAt ? Date.parse(startedAt) : Number.NaN;
  // A crashed attempt has no live process to finish it. Release the edit lock
  // once Printify's one-hour lock window has passed (or the timestamp is
  // missing), so admins are not blocked forever.
  if (
    !Number.isFinite(startedMs) ||
    Date.now() - startedMs >= STALE_PUBLISH_MS
  ) {
    return null;
  }

  return NextResponse.json(
    { error: "Wait for the Printify publish to finish before editing this product." },
    { status: 409, headers: NO_STORE },
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requireAdmin();
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json({ product }, { headers: NO_STORE });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requireAdmin();
  const { id } = await params;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body." },
      { status: 400, headers: NO_STORE },
    );
  }

  const existing = await getProductById(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  const blocked = publishInFlight(existing);
  if (blocked) return blocked;

  const product = await updateProduct(id, payload as Partial<ProductInput>);
  if (!product) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json({ product }, { headers: NO_STORE });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requireAdmin();
  const { id } = await params;
  const existing = await getProductById(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  const blocked = publishInFlight(existing);
  if (blocked) return blocked;

  const ok = await deleteProduct(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
