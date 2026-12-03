/**
 * Small, dependency-free colour helpers.
 *
 * Used to derive tints and soft backgrounds from the two colours stored on a
 * product colourway. All inputs are 3- or 6-digit hex strings.
 */

export function parseHex(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;

  if (full.length !== 6 || /[^0-9a-f]/i.test(full)) return [0, 0, 0];

  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function toHex(value: number): string {
  return Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, "0");
}

/** Mix two hex colours. `amount` 0 = a, 1 = b. */
export function mixHex(a: string, b: string, amount: number): string {
  const clamped = Math.min(1, Math.max(0, amount));
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return `#${toHex(ar + (br - ar) * clamped)}${toHex(ag + (bg - ag) * clamped)}${toHex(
    ab + (bb - ab) * clamped,
  )}`;
}

export function hexToRgba(hex: string, opacity: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/** True when a swatch needs dark text/icons on top of it. */
export function isLightColor(hex: string): boolean {
  const [r, g, b] = parseHex(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

/**
 * Soft studio backdrop for product media, derived from the colourway so each
 * card feels intentional rather than templated.
 */
export function productBackdrop(base: string, accent: string): string {
  const tint = mixHex(base, "#FFFFFF", 0.55);
  const glow = hexToRgba(accent, 0.16);
  return [
    `radial-gradient(120% 90% at 30% 18%, ${hexToRgba("#FFFFFF", 0.9)} 0%, ${hexToRgba(
      "#FFFFFF",
      0,
    )} 62%)`,
    `radial-gradient(90% 70% at 78% 88%, ${glow} 0%, ${hexToRgba(accent, 0)} 70%)`,
    `linear-gradient(155deg, ${tint} 0%, ${mixHex(base, "#FFFFFF", 0.78)} 100%)`,
  ].join(", ");
}
