import { NextResponse } from "next/server";
import { get } from "@vercel/blob";

import { guard } from "@/lib/security/guard";
import { verifyDesignToken } from "@/lib/custom-design/token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Streams a private artwork preview. The capability token travels only in the
 * POST body: it never appears in a URL, referrer or browser history entry.
 */
export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "custom-design-preview",
    limit: 120,
    windowMs: 10 * 60 * 1000,
    message: "Too many preview requests. Please wait a little.",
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

  const body = payload as { token?: unknown };
  const token = typeof body?.token === "string" ? body.token : "";
  const design = verifyDesignToken(token);
  if (!design) {
    return NextResponse.json(
      { error: "This preview is no longer available." },
      { status: 403, headers: NO_STORE },
    );
  }

  try {
    const result = await get(design.pathname, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return NextResponse.json(
        { error: "This preview is no longer available." },
        { status: 404, headers: NO_STORE },
      );
    }

    return new Response(result.stream, {
      status: 200,
      headers: {
        "Content-Type": design.contentType,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "This preview is no longer available." },
      { status: 500, headers: NO_STORE },
    );
  }
}
