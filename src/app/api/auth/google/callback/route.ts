import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { isAdminEmail } from "@/lib/auth/admin";
import {
  exchangeGoogleCode,
  fetchGoogleProfile,
  GOOGLE_STATE_COOKIE,
  googleCallbackUrl,
  noncesMatch,
  stateCookieOptions,
  verifyOAuthState,
} from "@/lib/auth/google";
import { safeNextPath } from "@/lib/auth/paths";
import { createSession } from "@/lib/auth/session";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { User } from "@/lib/db/models/user";
import { sendWelcomeEmail } from "@/lib/email/send";
import { POLICY_VERSIONS } from "@/lib/legal/policies";
import { clientKey, rateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

function clearStateCookie(store: Awaited<ReturnType<typeof cookies>>): void {
  store.set(GOOGLE_STATE_COOKIE, "", { ...stateCookieOptions(), maxAge: 0 });
}

function errorRedirect(
  request: Request,
  store: Awaited<ReturnType<typeof cookies>>,
  code: string,
): NextResponse {
  clearStateCookie(store);
  return NextResponse.redirect(new URL(`/account?error=${code}`, request.url), {
    headers: NO_STORE,
  });
}

export async function GET(request: Request) {
  const store = await cookies();

  if (!isDatabaseConfigured()) {
    return errorRedirect(request, store, "google_unavailable");
  }

  const limit = rateLimit(`google_callback:${clientKey(request)}`, {
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.ok) {
    return errorRedirect(request, store, "google_rate_limit");
  }

  const url = new URL(request.url);
  if (url.searchParams.has("error")) {
    return errorRedirect(request, store, "google_denied");
  }

  const code = url.searchParams.get("code");
  const stateNonce = url.searchParams.get("state");
  if (!code || !stateNonce) {
    return errorRedirect(request, store, "google_invalid_state");
  }

  // The URL carries only an opaque nonce. The verifier and destination live in
  // the signed, httpOnly cookie and are never reflected back by Google.
  let oauthState;
  try {
    oauthState = verifyOAuthState(store.get(GOOGLE_STATE_COOKIE)?.value);
  } catch {
    oauthState = null;
  }
  if (!oauthState || !noncesMatch(oauthState.nonce, stateNonce)) {
    return errorRedirect(request, store, "google_invalid_state");
  }
  if (oauthState.policyVersion !== POLICY_VERSIONS.terms) {
    return errorRedirect(request, store, "google_terms");
  }

  // Consume the state before doing any external work so a replay cannot reuse it.
  clearStateCookie(store);

  const accessToken = await exchangeGoogleCode({
    code,
    codeVerifier: oauthState.codeVerifier,
    callbackUrl: googleCallbackUrl(request.url),
  });
  if (!accessToken) {
    return errorRedirect(request, store, "google_failed");
  }

  const profileResult = await fetchGoogleProfile(accessToken);
  if (!profileResult.ok) {
    return errorRedirect(
      request,
      store,
      profileResult.reason === "unverified"
        ? "google_unverified"
        : "google_failed",
    );
  }
  const profile = profileResult.profile;

  const role: "admin" | "customer" = isAdminEmail(profile.email)
    ? "admin"
    : "customer";

  let userId: string;
  let welcomeRecipient: { email: string; name: string } | null = null;
  const now = new Date();

  try {
    await connectToDatabase();

    // Google's `sub` is the stable identity. Look it up first so an email change
    // updates the existing account instead of creating a duplicate or tripping
    // the unique provider index. Email is only a conflict probe.
    const existing = await User.findOne({
      $or: [
        { oauthProvider: "google", oauthProviderId: profile.providerAccountId },
        { email: profile.email },
      ],
    })
      .select({
        oauthProvider: 1,
        oauthProviderId: 1,
        oauthLinkedAt: 1,
        termsAcceptedAt: 1,
      })
      .lean();

    // Never auto-link by email alone. Both the provider and the exact Google id
    // must already match; password-only or partially migrated records conflict.
    if (
      existing &&
      !(
        existing.oauthProvider === "google" &&
        existing.oauthProviderId === profile.providerAccountId
      )
    ) {
      return errorRedirect(request, store, "google_link_conflict");
    }

    const oauthFields = {
      oauthProvider: "google" as const,
      oauthProviderId: profile.providerAccountId,
      oauthEmailVerified: true,
      // Google has already verified this address. Record it so the account UI
      // does not ask for a second verification that Google cannot provide.
      emailVerifiedAt: now,
      // Preserve the original link time on later sign-ins.
      ...(existing?.oauthLinkedAt ? {} : { oauthLinkedAt: now }),
    };

    if (existing) {
      userId = String(existing._id);
      await User.updateOne(
        { _id: existing._id },
        {
          $set: {
            ...oauthFields,
            email: profile.email,
            // The allowlist is the source of truth, as in the password flow.
            role,
            // The UI obtained fresh acceptance for this sign-in, so record it
            // on every login rather than leaving a stale version on file.
            termsVersion: oauthState.policyVersion,
            termsAcceptedAt: now,
          },
        },
      );
    } else {
      const created = await User.create({
        ...oauthFields,
        name: profile.name ?? profile.email.split("@")[0] ?? "Foldren customer",
        email: profile.email,
        role,
        termsVersion: POLICY_VERSIONS.terms,
        termsAcceptedAt: now,
      });
      userId = String(created._id);
      welcomeRecipient = { email: created.email, name: created.name };
    }

    await createSession(userId, request.headers.get("user-agent"));
  } catch {
    return errorRedirect(request, store, "google_failed");
  }

  if (welcomeRecipient) {
    try {
      await sendWelcomeEmail(welcomeRecipient.email, welcomeRecipient.name);
    } catch {
      console.error("[email] Could not send the Google welcome email");
    }
  }

  const destination = role === "admin" ? "/admin" : safeNextPath(oauthState.next);
  return NextResponse.redirect(new URL(destination, request.url), {
    headers: NO_STORE,
  });
}
