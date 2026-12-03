import { NextResponse } from "next/server";
import { z } from "zod";

import {
  CoarenaError,
  isCoarenaConfigured,
  sendFeedback,
} from "@/lib/ai/coarena";
import { checkRateLimit } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 10 * 60_000;

const feedbackSchema = z.object({
  requestId: z.string().trim().min(1).max(200),
  rating: z.enum(["up", "down"]),
  note: z.string().trim().max(500).optional(),
});

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";
  return `feedback:${ip}`;
}

export async function POST(request: Request) {
  if (!isCoarenaConfigured()) {
    return NextResponse.json(
      { error: "The assistant is not configured yet." },
      { status: 503 },
    );
  }

  const limit = checkRateLimit(clientKey(request), RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many feedback requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400 });
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Send a requestId and a rating of up or down." },
      { status: 400 },
    );
  }

  try {
    const result = await sendFeedback({
      requestId: parsed.data.requestId,
      rating: parsed.data.rating,
      note: parsed.data.note,
    });

    return NextResponse.json(
      { ok: true, rating: result.rating },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof CoarenaError) {
      console.error(
        `[assistant-feedback] ${error.code} (${error.status}): ${error.message}`,
      );
    } else {
      console.error("[assistant-feedback] unexpected error", error);
    }

    return NextResponse.json(
      { error: "Could not record feedback right now." },
      { status: 502 },
    );
  }
}
