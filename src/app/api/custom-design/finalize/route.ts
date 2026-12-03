import { NextResponse } from "next/server";
import { del, get, put } from "@vercel/blob";

import { guard } from "@/lib/security/guard";
import { signDesignToken } from "@/lib/custom-design/token";
import {
  CUSTOM_DESIGN_MAX_BYTES,
  CUSTOM_DESIGN_MIME_BY_EXTENSION,
  isCustomDesignPathname,
  sanitizeSvg,
  safeCustomDesignFilename,
  validateCustomDesignBytes,
} from "@/lib/custom-design/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

async function discard(pathname: string): Promise<void> {
  try {
    await del(pathname);
  } catch {
    // Best effort only: never surface provider errors to the browser.
  }
}

async function readBytes(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > CUSTOM_DESIGN_MAX_BYTES) {
      reader.releaseLock();
      throw new Error("too large");
    }
    chunks.push(Buffer.from(value));
  }

  return Buffer.concat(chunks);
}

/** Verifies the uploaded bytes and exchanges them for a signed design reference. */
export async function POST(request: Request) {
  const blocked = guard(request, {
    name: "custom-design-finalize",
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

  const body = payload as {
    pathname?: unknown;
    contentType?: unknown;
    filename?: unknown;
  };
  const pathname = body?.pathname;
  const contentType =
    typeof body?.contentType === "string" ? body.contentType : "";
  const filename =
    typeof body?.filename === "string" ? safeCustomDesignFilename(body.filename) : "";

  if (!isCustomDesignPathname(pathname)) {
    return NextResponse.json(
      { error: "That upload is not recognized." },
      { status: 400, headers: NO_STORE },
    );
  }

  const dot = pathname.lastIndexOf(".");
  const extension = pathname.slice(dot + 1);
  if (CUSTOM_DESIGN_MIME_BY_EXTENSION[extension] !== contentType) {
    await discard(pathname);
    return NextResponse.json(
      { error: "The file type did not match the upload." },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) {
      return NextResponse.json(
        { error: "The upload was not found. Please try again." },
        { status: 404, headers: NO_STORE },
      );
    }

    const bytes = await readBytes(result.stream);
    const declared = validateCustomDesignBytes(bytes, { extension, contentType });
    if (!declared) {
      await discard(pathname);
      return NextResponse.json(
        { error: "That file is not a valid PNG, JPG, JPEG, SVG or PDF." },
        { status: 400, headers: NO_STORE },
      );
    }

    if (extension === "svg") {
      const sanitized = sanitizeSvg(bytes.toString("utf8"));
      if (!sanitized) {
        await discard(pathname);
        return NextResponse.json(
          { error: "That SVG contains unsupported content." },
          { status: 400, headers: NO_STORE },
        );
      }
      await put(pathname, Buffer.from(sanitized), {
        access: "private",
        contentType,
        allowOverwrite: true,
      });
    }

    const design = {
      pathname,
      token: signDesignToken({
        pathname,
        contentType: declared.contentType,
        size: bytes.length,
        iat: Date.now(),
      }),
      contentType: declared.contentType,
      size: bytes.length,
      filename: filename || "design",
      extension: declared.extension,
    };

    return NextResponse.json({ design }, { headers: NO_STORE });
  } catch {
    await discard(pathname);
    return NextResponse.json(
      { error: "Your design could not be saved. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}
