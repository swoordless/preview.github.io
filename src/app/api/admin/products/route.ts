import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";
import { createProduct, getAllProducts } from "@/lib/catalog/repository";
import type { ProductInput } from "@/lib/catalog/repository";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET() {
  await requireAdmin();
  const products = await getAllProducts();
  return NextResponse.json({ products }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  await requireAdmin();

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body." },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const product = await createProduct(payload as ProductInput);
    return NextResponse.json({ product }, { status: 201, headers: NO_STORE });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not create product.";
    return NextResponse.json({ error: message }, { status: 422, headers: NO_STORE });
  }
}
