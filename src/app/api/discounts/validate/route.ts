import { NextResponse } from "next/server";

import { DiscountError, resolveDiscount } from "@/lib/discounts/resolve";
import { guard } from "@/lib/security/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Prices a code for the checkout screen. The subtotal is only used for this
 * preview; `prepareCheckout` resolves the same code again against the catalog
 * before anything is charged.
 */
export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "discount-validate",
    limit: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) return blocked;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body." },
      { status: 400, headers: NO_STORE },
    );
  }

  const body = payload as { code?: unknown; subtotal?: unknown };
  const code = typeof body?.code === "string" ? body.code : "";
  const subtotal = Math.max(0, Math.floor(Number(body?.subtotal) || 0));

  try {
    const discount = await resolveDiscount(code, subtotal);
    return NextResponse.json(discount, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof DiscountError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400, headers: NO_STORE },
      );
    }
    throw error;
  }
}
