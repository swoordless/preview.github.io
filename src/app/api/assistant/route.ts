import { NextResponse } from "next/server";
import { z } from "zod";

import {
  chatComplete,
  CoarenaError,
  isCoarenaConfigured,
} from "@/lib/ai/coarena";
import { answerLocally } from "@/lib/ai/local-assistant";
import { checkRateLimit } from "@/lib/ai/rate-limit";
import { buildStorefrontSystemPrompt } from "@/lib/ai/storefront-assistant";
import { getProducts } from "@/lib/catalog/repository";
import type { Product } from "@/lib/catalog/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 2_000;
const MAX_HISTORY = 10;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 10 * 60_000;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
});

const requestSchema = z.object({
  messages: z.array(messageSchema).min(1).max(MAX_MESSAGES),
});

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";
  return `assistant:${ip}`;
}

function errorResponse(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

function localReply(
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  products: Product[],
) {
  const latest = [...messages].reverse().find((message) => message.role === "user");
  return NextResponse.json(
    {
      id: "",
      model: "storefront",
      reply: answerLocally(latest?.content ?? "", products),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const limit = checkRateLimit(clientKey(request), RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.ok) {
    return errorResponse(
      "Too many messages. Please wait a moment and try again.",
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Send a JSON body.", 400);
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      `Send between 1 and ${MAX_MESSAGES} messages, each under ${MAX_MESSAGE_LENGTH.toLocaleString(
        "en-US",
      )} characters.`,
      400,
    );
  }

  // Only the most recent turns are sent; the system prompt carries the rest.
  const messages = parsed.data.messages.slice(-MAX_HISTORY);

  // The catalog is the assistant's source of truth for products and fit. If the
  // database is unavailable, the demo catalog is still a valid fallback.
  let products: Product[] = [];
  try {
    const catalog = await getProducts({ perPage: 48 });
    products = catalog.items;
  } catch (error) {
    console.error("[assistant] catalog lookup failed", error);
  }

  if (!isCoarenaConfigured()) {
    return localReply(messages, products);
  }

  try {
    const result = await chatComplete({
      messages: [
        { role: "system", content: buildStorefrontSystemPrompt(products) },
        ...messages,
      ],
      temperature: 0.4,
      maxTokens: 500,
    });

    return NextResponse.json(
      { id: result.id, model: result.model, reply: result.content },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    // A missing, revoked or failing key must never leave a dead button. The
    // storefront can answer its own questions truthfully, so always fall back.
    if (error instanceof CoarenaError) {
      console.warn(
        `[assistant] Coarena unavailable (${error.code}, ${error.status}); using local answers`,
      );
    } else {
      console.error("[assistant] unexpected error", error);
    }
    return localReply(messages, products);
  }
}
