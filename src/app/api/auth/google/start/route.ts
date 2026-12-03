import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  buildGoogleAuthUrl,
  codeChallenge,
  createCodeVerifier,
  createOAuthState,
  googleCallbackUrl,
  googleConfig,
  GOOGLE_STATE_COOKIE,
  isGoogleConfigured,
  stateCookieOptions,
} from "@/lib/auth/google";
import { safeNextPath } from "@/lib/auth/paths";
import { isDatabaseConfigured } from "@/lib/db/mongoose";
import { POLICY_VERSIONS } from "@/lib/legal/policies";
import { clientKey, rateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

function errorRedirect(request: Request, code: string): NextResponse {
  return NextResponse.redirect(new URL(`/account?error=${code}`, request.url), {
    headers: NO_STORE,
  });
}

export async function GET(request: Request) {
  if (!isDatabaseConfigured() || !isGoogleConfigured()) {
    return errorRedirect(request, "google_unavailable");
  }

  const config = googleConfig();
  if (!config) return errorRedirect(request, "google_unavailable");

  const limit = rateLimit(`google_start:${clientKey(request)}`, {
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.ok) return errorRedirect(request, "google_rate_limit");

  const url = new URL(request.url);
  if (url.searchParams.get("terms") !== "1") {
    return errorRedirect(request, "google_terms");
  }

  const next = safeNextPath(url.searchParams.get("next") ?? undefined);
  const codeVerifier = createCodeVerifier();

  let created: ReturnType<typeof createOAuthState>;
  try {
    created = createOAuthState({
      codeVerifier,
      next,
      termsAccepted: true,
      policyVersion: POLICY_VERSIONS.terms,
    });
  } catch {
    return errorRedirect(request, "google_unavailable");
  }

  const store = await cookies();
  store.set(GOOGLE_STATE_COOKIE, created.cookie, stateCookieOptions());

  const authorizationUrl = buildGoogleAuthUrl({
    clientId: config.clientId,
    callbackUrl: googleCallbackUrl(request.url),
    state: created.state,
    codeChallenge: codeChallenge(codeVerifier),
  });

  return NextResponse.redirect(authorizationUrl, { headers: NO_STORE });
}
