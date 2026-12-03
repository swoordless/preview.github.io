/**
 * Coarena Model API client.
 *
 * Server-only. The API key lives in COARENA_API_KEY and must never reach the
 * browser: route handlers call this module, client components call the routes.
 *
 * Coarena exposes an OpenAI-compatible chat-completions endpoint, so the
 * request and response shapes below mirror OpenAI's. The free tier currently
 * covers `gpt-6-luna`, `gemini-3-8-flash` and `deepseek-v4-1-flash-1017`;
 * everything else needs credits.
 */

const DEFAULT_BASE_URL = "https://coarena.ai/api/v1";
const DEFAULT_MODEL = "gpt-6-luna";
const REQUEST_TIMEOUT_MS = 45_000;

export type CoarenaRole = "system" | "user" | "assistant";

export interface CoarenaMessage {
  role: CoarenaRole;
  content: string;
}

export interface CoarenaUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface CoarenaChatResult {
  /** Reply id, also accepted by the feedback endpoint. */
  id: string;
  model: string;
  content: string;
  usage: CoarenaUsage | null;
}

export type CoarenaRating = "up" | "down";

export interface CoarenaFeedbackInput {
  requestId: string;
  rating: CoarenaRating;
  note?: string;
  tags?: string[];
}

export interface CoarenaFeedbackResult {
  requestId: string;
  rating: string;
  note: string | null;
  tags: string[];
}

export class CoarenaError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = "coarena_error") {
    super(message);
    this.name = "CoarenaError";
    this.status = status;
    this.code = code;
  }
}

export function isCoarenaConfigured(): boolean {
  return Boolean(process.env.COARENA_API_KEY?.trim());
}

export function getCoarenaModel(): string {
  return process.env.COARENA_MODEL?.trim() || DEFAULT_MODEL;
}

interface CoarenaConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

function readConfig(): CoarenaConfig {
  const apiKey = process.env.COARENA_API_KEY?.trim();
  if (!apiKey) {
    throw new CoarenaError(
      "The assistant is not configured yet.",
      503,
      "not_configured",
    );
  }

  return {
    apiKey,
    baseUrl: (process.env.COARENA_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
      /\/+$/,
      "",
    ),
    model: getCoarenaModel(),
  };
}

/**
 * Bound a request with a timeout while still allowing the caller to abort.
 * Node's fetch rejects with the abort reason, so track the timeout explicitly.
 */
function createDeadline(signal?: AbortSignal) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", forwardAbort, { once: true });
  }

  return {
    signal: controller.signal,
    didTimeOut: () => timedOut,
    cleanup() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", forwardAbort);
    },
  };
}

async function postJson(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<unknown> {
  const config = readConfig();
  const deadline = createDeadline(signal);

  try {
    const response = await fetch(`${config.baseUrl}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: deadline.signal,
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => null)) as {
      error?: { message?: unknown; code?: unknown };
    } | null;

    if (!response.ok) {
      const error = payload?.error;
      const message =
        typeof error?.message === "string"
          ? error.message
          : `Coarena request failed (${response.status}).`;
      const code =
        typeof error?.code === "string" ? error.code : "upstream_error";
      throw new CoarenaError(message, response.status, code);
    }

    return payload;
  } catch (error) {
    if (error instanceof CoarenaError) throw error;

    if (deadline.didTimeOut()) {
      throw new CoarenaError(
        "The assistant took too long to answer. Please try again.",
        504,
        "timeout",
      );
    }

    if (signal?.aborted) {
      throw new CoarenaError("Request cancelled.", 499, "aborted");
    }

    throw new CoarenaError(
      "Could not reach the assistant. Please try again.",
      502,
      "network_error",
    );
  } finally {
    deadline.cleanup();
  }
}

export async function chatComplete(input: {
  messages: CoarenaMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}): Promise<CoarenaChatResult> {
  const config = readConfig();

  const payload = (await postJson(
    "/chat/completions",
    {
      model: input.model ?? config.model,
      messages: input.messages,
      temperature: input.temperature ?? 0.4,
      max_tokens: input.maxTokens ?? 500,
    },
    input.signal,
  )) as {
    id?: unknown;
    model?: unknown;
    choices?: Array<{ message?: { content?: unknown } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  } | null;

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new CoarenaError(
      "The assistant returned an empty reply.",
      502,
      "empty_reply",
    );
  }

  return {
    id: typeof payload?.id === "string" ? payload.id : "",
    model:
      typeof payload?.model === "string"
        ? payload.model
        : (input.model ?? config.model),
    content: content.trim(),
    usage: payload?.usage
      ? {
          promptTokens: payload.usage.prompt_tokens ?? 0,
          completionTokens: payload.usage.completion_tokens ?? 0,
          totalTokens: payload.usage.total_tokens ?? 0,
        }
      : null,
  };
}

export async function sendFeedback(
  input: CoarenaFeedbackInput,
): Promise<CoarenaFeedbackResult> {
  const note = input.note?.trim();
  const tags = input.tags?.map((tag) => tag.trim()).filter(Boolean);

  const payload = (await postJson("/feedback", {
    request_id: input.requestId,
    rating: input.rating,
    ...(note ? { note } : {}),
    ...(tags?.length ? { tags } : {}),
  })) as {
    request_id?: unknown;
    rating?: unknown;
    note?: unknown;
    tags?: unknown;
  } | null;

  return {
    requestId:
      typeof payload?.request_id === "string"
        ? payload.request_id
        : input.requestId,
    rating:
      typeof payload?.rating === "string" ? payload.rating : input.rating,
    note: typeof payload?.note === "string" ? payload.note : null,
    tags: Array.isArray(payload?.tags)
      ? payload.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
  };
}
