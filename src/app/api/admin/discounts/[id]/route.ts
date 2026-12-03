import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/session";
import {
  deleteDiscount,
  updateDiscount,
} from "@/lib/discounts/repository";

const NO_STORE = { "Cache-Control": "no-store" } as const;

const patchSchema = z.object({
  code: z.string().trim().min(2).max(40).optional(),
  type: z.enum(["percent", "fixed"]).optional(),
  value: z.coerce.number().int().min(0).optional(),
  minOrderCents: z.coerce.number().int().min(0).optional(),
  maxUses: z.coerce.number().int().min(1).optional().nullable(),
  expiresAt: z.string().trim().optional().nullable(),
  active: z.boolean().optional(),
  description: z.string().trim().max(200).optional().nullable(),
});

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
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400, headers: NO_STORE });
  }
  const parsed = patchSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid discount." },
      { status: 422, headers: NO_STORE },
    );
  }
  if (parsed.data.active === undefined && Object.keys(parsed.data).length === 1 && "active" in parsed.data) {
    // toggle convenience handled by client calling PATCH {active}
  }
  const discount = await updateDiscount(id, parsed.data);
  if (!discount) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json({ discount }, { headers: NO_STORE });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requireAdmin();
  const { id } = await params;
  const ok = await deleteDiscount(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
