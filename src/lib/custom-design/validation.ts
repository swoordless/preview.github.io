/**
 * Shared custom-artwork contracts. This module is intentionally dependency-free
 * so both the browser upload form and server routes can use the same rules.
 */

export const CUSTOM_DESIGN_MAX_BYTES = 10 * 1024 * 1024;
export const CUSTOM_DESIGN_ACCEPT = ".png,.jpg,.jpeg,.svg,.pdf";

const CUSTOM_DESIGN_PATH = /^custom-design\/[0-9a-f-]{36}\.(png|jpe?g|svg|pdf)$/;

/** Only server-generated private Blob paths are accepted. */
export function isCustomDesignPathname(value: unknown): value is string {
  return typeof value === "string" && CUSTOM_DESIGN_PATH.test(value);
}

export const CUSTOM_DESIGN_MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

export interface CustomDesignFileInfo {
  extension: string;
  contentType: string;
}

function extensionGroup(extension: string): string | null {
  const mime = CUSTOM_DESIGN_MIME_BY_EXTENSION[extension];
  return mime ? EXTENSION_BY_MIME[mime] ?? null : null;
}

/** Validate only the metadata the browser gives us; bytes are checked later. */
export function normalizeCustomDesignFile(input: {
  name: string;
  type: string;
  size: number;
}): CustomDesignFileInfo | null {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const type = typeof input.type === "string" ? input.type.trim().toLowerCase() : "";
  const dot = name.lastIndexOf(".");
  const extension = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
  const expected = CUSTOM_DESIGN_MIME_BY_EXTENSION[extension];

  if (!expected || expected !== type) return null;
  if (!Number.isInteger(input.size) || input.size <= 0) return null;
  if (input.size > CUSTOM_DESIGN_MAX_BYTES) return null;

  return { extension, contentType: type };
}

/** Display-only: the stored Blob path is always server-generated. */
export function safeCustomDesignFilename(name: string): string {
  const base =
    typeof name === "string"
      ? name.replace(/\\/g, "/").split("/").pop() ?? ""
      : "";
  const cleaned = base
    .normalize("NFKC")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 120);

  return cleaned || "design";
}

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: false })
    .decode(bytes)
    .replace(/^\uFEFF/, "");
}

function looksLikeSvg(source: string): boolean {
  return /^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(source);
}

/** Identify a type from magic bytes rather than a supplied filename. */
export function detectCustomDesignExtension(bytes: Uint8Array): string | null {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) return null;

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }

  if (bytes.length >= 5 && decodeUtf8(bytes.subarray(0, 5)) === "%PDF-") {
    return "pdf";
  }

  if (!bytes.includes(0)) {
    const source = decodeUtf8(bytes);
    if (looksLikeSvg(source)) return "svg";
  }

  return null;
}

/**
 * Conservative SVG gate. A rejected SVG is deleted from Blob; accepting a
 * script-bearing one would turn a private preview into an execution surface.
 */
export function sanitizeSvg(source: string): string | null {
  if (typeof source !== "string" || source.length === 0) return null;
  if (source.length > CUSTOM_DESIGN_MAX_BYTES) return null;
  if (source.includes("\0")) return null;
  if (!looksLikeSvg(source)) return null;

  const dangerous = [
    /<!DOCTYPE/i,
    /<!ENTITY/i,
    /<script[\s>]/i,
    /<\/script\s*>/i,
    /on[a-z]+\s*=/i,
    /<foreignObject[\s>]/i,
    /<(?:iframe|object|embed|animate|set)[\s>]/i,
    /\b(?:href|src)\s*=\s*["']\s*(?:javascript:|data:text\/html|https?:|\/\/)/i,
    /url\s*\(\s*["']?\s*(?:javascript:|https?:|\/\/)/i,
  ];

  if (dangerous.some((pattern) => pattern.test(source))) return null;
  return source.trim();
}

/** Final server-side check after the bytes have been read from private Blob. */
export function validateCustomDesignBytes(
  bytes: Uint8Array,
  declared: CustomDesignFileInfo,
): CustomDesignFileInfo | null {
  if (!declared) return null;
  if (CUSTOM_DESIGN_MIME_BY_EXTENSION[declared.extension] !== declared.contentType) {
    return null;
  }
  if (bytes.length === 0 || bytes.length > CUSTOM_DESIGN_MAX_BYTES) return null;

  const detected = detectCustomDesignExtension(bytes);
  if (!detected) return null;

  if (detected !== extensionGroup(declared.extension)) return null;
  if (declared.extension === "svg" && !sanitizeSvg(decodeUtf8(bytes))) return null;

  return { extension: declared.extension, contentType: declared.contentType };
}
