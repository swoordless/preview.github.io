import { NextResponse } from "next/server";

import { accountProfileSchema } from "@/lib/account/validation";
import {
  buildProfileUpdate,
  PROFILE_MESSAGES,
} from "@/lib/account/settings";
import { firstIssueMessage } from "@/lib/auth/validation";
import { getSessionUser } from "@/lib/auth/session";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { User } from "@/lib/db/models/user";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";
import { isSameOrigin } from "@/lib/security/request";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Saves the signed-in customer's Settings details.
 *
 * The body never carries a user id: the filter comes only from the live
 * session. Nothing from the body, the account, or the address is logged or
 * echoed back; the response is a fixed status message.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request did not come from the storefront." },
      { status: 403, headers: NO_STORE },
    );
  }

  const limit = rateLimit(`account_profile:${clientKey(request)}`, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return tooManyRequests(
      limit.retryAfter,
      "Too many settings updates. Please wait a little.",
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Accounts are not available yet. Please try again later." },
      { status: 503, headers: NO_STORE },
    );
  }

  const viewer = await getSessionUser();
  if (!viewer) {
    return NextResponse.json(
      { error: PROFILE_MESSAGES.unauthorized },
      { status: 401, headers: NO_STORE },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a JSON body." },
      { status: 400, headers: NO_STORE },
    );
  }

  const parsed = accountProfileSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstIssueMessage(parsed.error) },
      { status: 422, headers: NO_STORE },
    );
  }

  await connectToDatabase();
  const { filter, update } = buildProfileUpdate(parsed.data, viewer.id);
  await User.updateOne(filter, update);

  return NextResponse.json(
    { ok: true, message: PROFILE_MESSAGES.saved },
    { headers: NO_STORE },
  );
}
