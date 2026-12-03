import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/session";
import {
  createDiscount,
  listDiscounts,
} from "@/lib/discounts/repository";

const NO_STORE = { "Cache-Control": "no-store" } as const;

const schema = z.object({
  code: z.string().trim().min(2).max(40),
  type: z.enum(["percent", "fixed"]).default("percent"),
  value: z.coerce.number().int().min(0),
  minOrderCents: z.coerce.number().int().min(0).default(0),
  maxUses: z.coerce.number().int().min(1).optional().nullable(),
  expiresAt: z.string().trim().optional().nullable(),
  active: z.boolean().default(true),
  description: z.string().trim().max(200).optional().nullable(),
});

export async function GET() {
  await requireAdmin();
  const discounts = await listDiscounts();
  return NextResponse.json({ discounts }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  await requireAdmin();
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400, headers: NO_STORE });
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid discount." },
      { status: 422, headers: NO_STORE },
    );
  }
  try {
    const discount = await createDiscount(parsed.data);
    return NextResponse.json({ discount }, { status: 201, headers: NO_STORE });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create discount." },
      { status: 422, headers: NO_STORE },
    );
  }
}
