import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";
import { issueSignedToken, presignUrl } from "@vercel/blob";

import { guard } from "@/lib/security/guard";
import {
  CUSTOM_DESIGN_MAX_BYTES,
  isCustomDesignPathname,
  normalizeCustomDesignFile,
} from "@/lib/custom-design/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const EXPIRY_MS = 15 * 60 * 1000;

/**
 * Issues a short-lived, pathname-scoped PUT URL so the browser can stream a
 * private artwork upload straight to Blob without hitting the route body limit.
 */
export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "custom-design-upload",
    limit: 20,
    windowMs: 10 * 60 * 1000,
    message: "Too many upload requests. Please wait a little.",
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

  const body = payload as { name?: unknown; type?: unknown; size?: unknown };
  const declared = normalizeCustomDesignFile({
    name: typeof body?.name === "string" ? body.name : "",
    type: typeof body?.type === "string" ? body.type : "",
    size: typeof body?.size === "number" ? body.size : -1,
  });

  if (!declared) {
    return NextResponse.json(
      { error: "Choose a PNG, JPG, JPEG, SVG or PDF under 10MB." },
      { status: 400, headers: NO_STORE },
    );
  }

  const pathname = `custom-design/${randomUUID()}.${declared.extension}`;
  if (!isCustomDesignPathname(pathname)) {
    return NextResponse.json(
      { error: "The upload could not be prepared." },
      { status: 400, headers: NO_STORE },
    );
  }

  const validUntil = Date.now() + EXPIRY_MS;

  try {
    const signed = await issueSignedToken({
      pathname,
      operations: ["put"],
      allowedContentTypes: [declared.contentType],
      maximumSizeInBytes: CUSTOM_DESIGN_MAX_BYTES,
      validUntil,
    });

    const { presignedUrl } = await presignUrl(signed, {
      operation: "put",
      access: "private",
      pathname,
      allowedContentTypes: [declared.contentType],
      maximumSizeInBytes: CUSTOM_DESIGN_MAX_BYTES,
      validUntil,
    });

    return NextResponse.json(
      { uploadUrl: presignedUrl, pathname, expiresAt: new Date(validUntil).toISOString() },
      { headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { error: "The upload could not be prepared." },
      { status: 500, headers: NO_STORE },
    );
  }
}
