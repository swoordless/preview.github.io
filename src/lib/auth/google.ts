import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { z } from "zod";

/**
 * Google OAuth helpers.
 *
 * The flow is deliberately self-contained: no third-party auth SDK, no client
 * secrets in the browser, and no trust placed in data returned by the client.
 * The state cookie is signed with `AUTH_SECRET`, carries the PKCE verifier, and
 * is removed as soon as the callback consumes it.
 */

export const GOOGLE_STATE_COOKIE = "forma_oauth_google";
const STATE_TTL_MS = 10 * 60 * 1000;

const stateSchema = z.object({
  nonce: z.string().min(16),
  codeVerifier: z.string().min(43),
  next: z.string(),
  termsAccepted: z.literal(true),
  policyVersion: z.string(),
  createdAt: z.number().int().positive(),
});

export type GoogleOAuthState = z.infer<typeof stateSchema>;

const tokenSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().optional(),
  expires_in: z.number().optional(),
  id_token: z.string().optional(),
  scope: z.string().optional(),
});

const profileSchema = z.object({
  sub: z.string().min(1),
  email: z.string().trim().email(),
  email_verified: z
    .union([z.boolean(), z.literal("true"), z.literal("false")])
    .transform((value) => value === true || value === "true"),
  name: z.string().trim().min(1).transform((value) => value.slice(0, 80)).optional(),
  given_name: z
    .string()
    .trim()
    .min(1)
    .transform((value) => value.slice(0, 80))
    .optional(),
});

export interface GoogleProfile {
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
}

export type GoogleProfileResult =
  | { ok: true; profile: GoogleProfile }
  | { ok: false; reason: "unverified" | "failed" };

const MIN_AUTH_SECRET_BYTES = 32;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

function hasStrongAuthSecret(value: string | undefined): boolean {
  const secret = value?.trim();
  if (!secret || secret.length < MIN_AUTH_SECRET_BYTES) return false;
  // Node's base64url decoder ignores invalid characters, so check the charset
  // explicitly and reject repeated-character values that decode to 32 bytes.
  if (!BASE64URL.test(secret)) return false;
  const decoded = Buffer.from(secret, "base64url");
  return (
    decoded.length >= MIN_AUTH_SECRET_BYTES && new Set(decoded).size >= 16
  );
}

export function googleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function isGoogleConfigured(): boolean {
  return Boolean(googleConfig() && hasStrongAuthSecret(process.env.AUTH_SECRET));
}

export function googleCallbackUrl(requestUrl: string): string {
  // In production the callback must match the host the visitor actually used.
  // Deriving it from the request keeps preview deployments and the custom
  // alias working without a per-environment variable. The override exists only
  // for local development, where the request host can be rewritten by tooling.
  const override = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (override && process.env.NODE_ENV !== "production") return override;
  return new URL("/api/auth/google/callback", requestUrl).toString();
}

export function stateCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: Math.floor(STATE_TTL_MS / 1000),
  };
}

export function createCodeVerifier(): string {
  return randomBytes(32).toString("base64url");
}

export function codeChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

function authSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!hasStrongAuthSecret(secret)) {
    throw new Error(
      `AUTH_SECRET must decode to at least ${MIN_AUTH_SECRET_BYTES} random bytes`,
    );
  }
  return secret!;
}

export function createOAuthState(input: {
  codeVerifier: string;
  next: string;
  termsAccepted: boolean;
  policyVersion: string;
}): { state: string; cookie: string } {
  if (!input.termsAccepted) {
    throw new Error("Terms must be accepted before starting Google sign-in");
  }

  // Only this random nonce goes into the URL. The PKCE verifier stays in the
  // httpOnly cookie, so it is never echoed back by the authorization server or
  // written into browser history and third-party logs.
  const nonce = randomBytes(24).toString("base64url");
  const record = stateSchema.parse({
    nonce,
    codeVerifier: input.codeVerifier,
    next: input.next,
    termsAccepted: true,
    policyVersion: input.policyVersion,
    createdAt: Date.now(),
  });

  const body = Buffer.from(JSON.stringify(record)).toString("base64url");
  const signature = createHmac("sha256", authSecret())
    .update(body)
    .digest("base64url");

  return { state: nonce, cookie: `${body}.${signature}` };
}

/** Returns null for missing, malformed, expired or tampered state. */
export function verifyOAuthState(cookie: string | undefined): GoogleOAuthState | null {
  if (!cookie) return null;

  const [body, signature] = cookie.split(".");
  if (!body || !signature) return null;

  const expected = createHmac("sha256", authSecret())
    .update(body)
    .digest("base64url");
  const supplied = Buffer.from(signature);
  const computed = Buffer.from(expected);
  if (supplied.length !== computed.length || !timingSafeEqual(supplied, computed)) {
    return null;
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const parsed = stateSchema.safeParse(decoded);
  if (!parsed.success) return null;
  if (Date.now() - parsed.data.createdAt > STATE_TTL_MS) return null;

  return parsed.data;
}

/** Constant-time comparison for the nonce reflected by Google. */
export function noncesMatch(expected: string, received: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function buildGoogleAuthUrl(input: {
  clientId: string;
  callbackUrl: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", input.clientId);
  url.searchParams.set("redirect_uri", input.callbackUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("access_type", "online");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("state", input.state);
  url.searchParams.set("code_challenge", input.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export async function exchangeGoogleCode(input: {
  code: string;
  codeVerifier: string;
  callbackUrl: string;
}): Promise<string | null> {
  const config = googleConfig();
  if (!config) return null;

  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code: input.code,
    code_verifier: input.codeVerifier,
    grant_type: "authorization_code",
    redirect_uri: input.callbackUrl,
  });

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
      cache: "no-store",
    });
    if (!response.ok) return null;

    const parsed = tokenSchema.safeParse(await response.json().catch(() => null));
    return parsed.success ? parsed.data.access_token : null;
  } catch {
    return null;
  }
}

/**
 * Google's HTTPS userinfo endpoint is authoritative for the account identifier
 * and verified-email flag. The authorization code is bound to this client by
 * PKCE, so an intercepted code cannot be exchanged without the verifier.
 */
export async function fetchGoogleProfile(
  accessToken: string,
): Promise<GoogleProfileResult> {
  try {
    const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!response.ok) return { ok: false, reason: "failed" };

    const parsed = profileSchema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) return { ok: false, reason: "failed" };
    if (!parsed.data.email_verified) return { ok: false, reason: "unverified" };

    const data = parsed.data;
    return {
      ok: true,
      profile: {
        providerAccountId: data.sub,
        email: data.email.toLowerCase(),
        emailVerified: true,
        name: data.name ?? data.given_name ?? null,
      },
    };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
