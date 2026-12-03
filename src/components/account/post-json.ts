import type { VerificationState } from "@/lib/auth/verification-access";

export interface JsonResult {
  ok: boolean;
  status: number;
  payload: {
    error?: string;
    message?: string;
    redirectTo?: string;
    emailSent?: boolean;
    state?: VerificationState;
    retryAfter?: number;
  } | null;
}

export async function postJson(url: string, body: unknown): Promise<JsonResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as JsonResult["payload"];
  return { ok: response.ok, status: response.status, payload };
}
