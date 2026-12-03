import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import { uploadPrintifyImage } from "./client";
import { PublishInputError } from "./publish-service";

const MAX_ARTWORK_BYTES = 10 * 1024 * 1024;
const MAX_REDIRECTS = 3;

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const BLOB_HOST_SUFFIXES = [
  ".public.blob.vercel-storage.com",
  ".blob.vercel-storage.com",
];

function configuredHosts(): string[] {
  const extra = (process.env.PRINTIFY_ARTWORK_HOSTS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL;
  if (siteUrl) {
    try {
      extra.push(new URL(siteUrl).hostname.toLowerCase());
    } catch {
      // An invalid canonical URL does not grant any additional hosts.
    }
  }

  return extra;
}

function isAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return (
    configuredHosts().includes(host) ||
    BLOB_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  );
}

/** Block loopback, link-local, private, carrier-grade NAT and reserved IPs. */
export function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [first, second] = address.split(".").map(Number);
    return (
      first === 0 ||
      first === 10 ||
      first === 127 ||
      first >= 224 ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) ||
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 198 && (second === 18 || second === 19))
    );
  }

  const lower = address.toLowerCase();
  if (lower.startsWith("::ffff:")) {
    return isPrivateAddress(lower.slice("::ffff:".length));
  }

  // 6to4 embeds the destination IPv4 in the first 32 bits after the prefix.
  if (lower.startsWith("2002:")) {
    const [first, second] = lower.slice("2002:".length).split(":");
    const high = Number.parseInt(first ?? "", 16);
    const low = Number.parseInt(second ?? "", 16);
    if (!Number.isFinite(high) || !Number.isFinite(low)) return true;
    return isPrivateAddress(
      `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`,
    );
  }

  // Teredo, NAT64 and deprecated IPv4-compatible addresses can all tunnel to
  // internal hosts, so fail closed instead of trying to decode every form.
  if (
    lower.startsWith("2001:0:") ||
    lower.startsWith("64:ff9b:") ||
    lower.startsWith("::")
  ) {
    return true;
  }

  return /^(fc|fd|fe[89ab])/.test(lower);
}

/**
 * Read an artwork response without buffering more than the upload limit.
 * The stream is cancelled as soon as the limit is exceeded.
 */
export async function readBoundedImageBody(
  response: Response,
): Promise<Buffer> {
  const declared = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > MAX_ARTWORK_BYTES) {
    throw new PublishInputError("The product image must be a file under 10 MB.");
  }
  if (!response.body) {
    throw new PublishInputError(
      "The product image could not be downloaded. Try again.",
    );
  }

  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_ARTWORK_BYTES) {
        await reader.cancel();
        throw new PublishInputError(
          "The product image must be a file under 10 MB.",
        );
      }
      chunks.push(Buffer.from(value));
    }
  } catch (error) {
    if (error instanceof PublishInputError) throw error;
    await reader.cancel().catch(() => undefined);
    throw new PublishInputError(
      "The product image could not be downloaded. Try again.",
    );
  }

  return Buffer.concat(chunks, total);
}

async function assertPublicImageUrl(target: URL): Promise<void> {
  if (target.protocol !== "http:" && target.protocol !== "https:") {
    throw new PublishInputError("The product image URL is invalid.");
  }
  if (!isAllowedHost(target.hostname)) {
    throw new PublishInputError("The product image host is not allowed.");
  }

  const addresses = await lookup(target.hostname, { all: true }).catch(
    () => [],
  );
  if (addresses.length === 0 || addresses.some((item) => isPrivateAddress(item.address))) {
    throw new PublishInputError("The product image URL is not reachable.");
  }
}

/**
 * Fetch the selected product artwork on the server and upload its bytes to the
 * Printify media library.
 *
 * The URL itself is never sent to Printify: it may contain a signed Blob token
 * that must stay outside upstream requests, logs, and admin responses. Hosts
 * and every redirect target are validated before a request is made so an
 * admin-controlled URL cannot reach internal services.
 */
export async function uploadArtworkFromUrl(url: string): Promise<string> {
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    throw new PublishInputError("The product image URL is invalid.");
  }

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertPublicImageUrl(target);

    let response: Response;
    try {
      response = await fetch(target, {
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new PublishInputError(
        "The product image could not be downloaded. Try again.",
      );
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location || hop === MAX_REDIRECTS) {
        throw new PublishInputError(
          "The product image could not be downloaded. Try again.",
        );
      }
      try {
        target = new URL(location, target);
      } catch {
        throw new PublishInputError("The product image URL is invalid.");
      }
      continue;
    }

    if (!response.ok) {
      throw new PublishInputError(
        "The product image could not be downloaded. Try again.",
      );
    }

    const mimeType = response.headers.get("content-type")?.split(";")[0]?.trim();
    const extension = mimeType ? EXTENSION_BY_MIME[mimeType] : undefined;
    if (!extension) {
      throw new PublishInputError(
        "Use a PNG, JPG, or WEBP product image before publishing.",
      );
    }

    const bytes = await readBoundedImageBody(response);
    if (bytes.length === 0) {
      throw new PublishInputError(
        "The product image must be a file under 10 MB.",
      );
    }

    const uploaded = await uploadPrintifyImage({
      fileName: `foldren-${Date.now()}.${extension}`,
      contents: bytes.toString("base64"),
    });

    return uploaded.id;
  }

  throw new PublishInputError(
    "The product image could not be downloaded. Try again.",
  );
}
