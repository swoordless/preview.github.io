import { createHmac, timingSafeEqual } from "node:crypto";

import {
  CUSTOM_DESIGN_MAX_BYTES,
  CUSTOM_DESIGN_MIME_BY_EXTENSION,
} from "./validation";

export interface CustomDesignTokenPayload {
  pathname: string;
  contentType: string;
  size: number;
  iat: number;
}

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const FUTURE_SKEW_MS = 5 * 60 * 1000;
const CUSTOM_DESIGN_PATH =
  /^custom-design\/[0-9a-f-]{36}\.(png|jpe?g|svg|pdf)$/;

function authSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("Custom design signing is unavailable.");
  }
  return secret;
}

function signature(body: string): string {
  return createHmac("sha256", authSecret()).update(body).digest("base64url");
}

export function signDesignToken(payload: CustomDesignTokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${signature(body)}`;
}

export function verifyDesignToken(token: string): CustomDesignTokenPayload | null {
  try {
    if (typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [body, supplied] = parts;
    if (!body || !supplied) return null;

    const expected = signature(body);
    const suppliedBytes = Buffer.from(supplied);
    const expectedBytes = Buffer.from(expected);
    if (suppliedBytes.length !== expectedBytes.length) return null;
    if (!timingSafeEqual(suppliedBytes, expectedBytes)) return null;

    const parsed: unknown = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    );
    if (!parsed || typeof parsed !== "object") return null;

    const payload = parsed as Record<string, unknown>;
    const { pathname, contentType, size, iat } = payload;

    if (typeof pathname !== "string" || !CUSTOM_DESIGN_PATH.test(pathname)) {
      return null;
    }
    const dot = pathname.lastIndexOf(".");
    const extension = pathname.slice(dot + 1);
    if (
      typeof contentType !== "string" ||
      CUSTOM_DESIGN_MIME_BY_EXTENSION[extension] !== contentType
    ) {
      return null;
    }
    if (
      typeof size !== "number" ||
      !Number.isInteger(size) ||
      size <= 0 ||
      size > CUSTOM_DESIGN_MAX_BYTES
    ) {
      return null;
    }
    if (
      typeof iat !== "number" ||
      !Number.isInteger(iat) ||
      iat > Date.now() + FUTURE_SKEW_MS ||
      iat < Date.now() - TOKEN_TTL_MS
    ) {
      return null;
    }

    return { pathname, contentType, size, iat };
  } catch {
    return null;
  }
}
