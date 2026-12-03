import {
  CUSTOM_DESIGN_MAX_BYTES,
  CUSTOM_DESIGN_MIME_BY_EXTENSION,
} from "./validation";

/**
 * A compact, signed reference to one private Blob object. It deliberately
 * contains no customer name, filename path, email or provider credential.
 */
export interface CustomDesignRef {
  pathname: string;
  token: string;
  contentType: string;
  size: number;
  filename: string;
  extension: string;
}

const CUSTOM_DESIGN_PATH =
  /^custom-design\/[0-9a-f-]{36}\.(png|jpe?g|svg|pdf)$/;

export function isCustomDesignRef(value: unknown): value is CustomDesignRef {
  if (!value || typeof value !== "object") return false;
  const design = value as Record<string, unknown>;

  return (
    typeof design.pathname === "string" &&
    CUSTOM_DESIGN_PATH.test(design.pathname) &&
    typeof design.token === "string" &&
    design.token.length > 0 &&
    typeof design.contentType === "string" &&
    CUSTOM_DESIGN_MIME_BY_EXTENSION[design.extension as string] ===
      design.contentType &&
    typeof design.filename === "string" &&
    design.filename.length > 0 &&
    design.filename.length <= 200 &&
    typeof design.size === "number" &&
    Number.isInteger(design.size) &&
    design.size > 0 &&
    design.size <= CUSTOM_DESIGN_MAX_BYTES
  );
}
