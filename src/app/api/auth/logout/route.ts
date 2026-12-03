import { NextResponse } from "next/server";

import { destroySession } from "@/lib/auth/session";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function POST() {
  await destroySession();
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
