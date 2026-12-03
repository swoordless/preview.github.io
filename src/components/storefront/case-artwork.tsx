/**
 * Deterministic product artwork.
 *
 * Real product photography will come from Cloudinary (Phase 2). Until then the
 * storefront renders each design as a vector case mock-up, generated from the
 * product's pattern + colourway. This keeps the UI honest: no external images,
 * no fake photography, and every colourway looks genuinely different.
 *
 * The component is a pure function of its props, so it renders identically on
 * the server and the client.
 */

import { useId, type ReactElement } from "react";

import type { CasePattern, ProductFinishSlug } from "@/lib/catalog/types";
import { hexToRgba as alpha, mixHex as mix } from "@/lib/color";
import { cn } from "@/lib/utils";

interface CaseArtworkProps {
  pattern: CasePattern;
  base: string;
  accent: string;
  /** Transparent shell (the "Clear" collection). */
  transparent?: boolean;
  /** Surface finish; changes only the sheen, never the artwork seed. */
  finish?: ProductFinishSlug;
  className?: string;
}

/* -------------------------------- seeded rng ------------------------------- */

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandom(seed: number) {
  let state = seed || 1;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --------------------------------- patterns -------------------------------- */

interface PatternProps {
  pattern: CasePattern;
  base: string;
  accent: string;
  /**
   * Seed for the geometry. Each pattern derives its own generator from it, so
   * a pattern can be re-rendered in isolation without changing its output.
   * Never share a stateful generator between components: a re-render would
   * then continue the sequence and break server/client markup parity.
   */
  seed: number;
}

function Terrazzo({ base, accent, seed }: PatternProps) {
  const random = createRandom(seed);
  const tones = [accent, mix(accent, base, 0.35), mix(accent, "#000000", 0.15)];
  return (
    <g>
      {Array.from({ length: 34 }).map((_, index) => {
        const x = 12 + random() * 276;
        const y = 18 + random() * 584;
        const size = 5 + random() * 13;
        const rotation = random() * 180;
        const fill = tones[index % tones.length];
        const isPolygon = random() > 0.45;
        return isPolygon ? (
          <rect
            key={index}
            x={x}
            y={y}
            width={size}
            height={size * (0.5 + random() * 0.7)}
            rx={2.5}
            fill={fill}
            opacity={0.55 + random() * 0.35}
            transform={`rotate(${rotation} ${x} ${y})`}
          />
        ) : (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={size * 0.45}
            fill={fill}
            opacity={0.5 + random() * 0.4}
          />
        );
      })}
    </g>
  );
}

function Marble({ base, accent, seed }: PatternProps) {
  const random = createRandom(seed);
  const paths = Array.from({ length: 6 }).map((_, index) => {
    const startY = 40 + index * 95 + random() * 30;
    const bend = 40 + random() * 90;
    return `M -20 ${startY} C 70 ${startY - bend}, 150 ${startY + bend}, 330 ${
      startY - bend * 0.4
    }`;
  });

  return (
    <g fill="none" strokeLinecap="round">
      {paths.map((path, index) => (
        <g key={index}>
          <path
            d={path}
            stroke={mix(accent, base, 0.25)}
            strokeWidth={7 + random() * 9}
            opacity={0.5}
          />
          <path
            d={path}
            stroke={accent}
            strokeWidth={1.2 + random() * 1.6}
            opacity={0.6}
            transform={`translate(0 ${3 + random() * 4})`}
          />
        </g>
      ))}
      <path
        d="M 210 -20 C 190 120, 260 210, 220 340 C 190 440, 250 540, 235 660"
        stroke={mix(accent, base, 0.1)}
        strokeWidth={10}
        opacity={0.28}
      />
    </g>
  );
}

function Botanical({ accent, base, seed }: PatternProps) {
  const random = createRandom(seed);
  const leaf = (x: number, y: number, scale: number, rotation: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}>
      <path
        d="M0 0 C 26 -18, 62 -14, 78 0 C 62 18, 26 24, 0 0 Z"
        fill={accent}
        opacity={0.82}
      />
      <path
        d="M4 0 C 28 -2, 52 -1, 74 0"
        stroke={mix(base, accent, 0.2)}
        strokeWidth={1.4}
        fill="none"
        opacity={0.55}
      />
    </g>
  );

  return (
    <g>
      <path
        d="M 150 -10 C 150 160, 120 300, 160 470 C 185 560, 175 600, 168 630"
        stroke={mix(accent, base, 0.45)}
        strokeWidth={2.2}
        fill="none"
        opacity={0.6}
      />
      {leaf(150, 120, 1.1, -28 + random() * 8)}
      {leaf(150, 205, 0.95, 158)}
      {leaf(150, 300, 1.25, -14)}
      {leaf(150, 392, 0.85, 170)}
      {leaf(150, 480, 1.0, -38)}
    </g>
  );
}

function Waves({ base, accent, seed }: PatternProps) {
  const random = createRandom(seed);
  return (
    <g fill="none">
      {Array.from({ length: 12 }).map((_, index) => {
        const y = 40 + index * 48;
        const amplitude = 10 + random() * 14;
        return (
          <path
            key={index}
            d={`M -10 ${y} C 60 ${y - amplitude}, 120 ${y + amplitude}, 180 ${y} S 280 ${
              y - amplitude
            }, 310 ${y}`}
            stroke={index % 3 === 0 ? accent : mix(accent, base, 0.55)}
            strokeWidth={index % 3 === 0 ? 2.4 : 1.4}
            opacity={index % 3 === 0 ? 0.7 : 0.45}
          />
        );
      })}
    </g>
  );
}

function Arcs({ accent, base }: PatternProps) {
  return (
    <g fill="none">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <circle
          key={index}
          cx={236}
          cy={150}
          r={70 + index * 52}
          stroke={index % 2 === 0 ? accent : mix(accent, base, 0.45)}
          strokeWidth={index % 2 === 0 ? 13 : 6}
          opacity={index % 2 === 0 ? 0.85 : 0.5}
        />
      ))}
      <circle cx={236} cy={150} r={26} fill={accent} opacity={0.9} />
    </g>
  );
}

function Grid({ accent, base }: PatternProps) {
  const step = 25;
  const lines: ReactElement[] = [];
  for (let x = step; x < 300; x += step) {
    lines.push(
      <line
        key={`v-${x}`}
        x1={x}
        y1={0}
        x2={x}
        y2={620}
        stroke={mix(accent, base, 0.25)}
        strokeWidth={1}
        opacity={0.5}
      />,
    );
  }
  for (let y = step; y < 620; y += step) {
    lines.push(
      <line
        key={`h-${y}`}
        x1={0}
        y1={y}
        x2={300}
        y2={y}
        stroke={mix(accent, base, 0.25)}
        strokeWidth={1}
        opacity={0.5}
      />,
    );
  }
  return <g>{lines}</g>;
}

function Checker({ accent }: PatternProps) {
  const size = 50;
  const cells: ReactElement[] = [];
  for (let row = 0; row < 13; row += 1) {
    for (let column = 0; column < 6; column += 1) {
      if ((row + column) % 2 === 0) {
        cells.push(
          <rect
            key={`${row}-${column}`}
            x={column * size}
            y={row * size}
            width={size}
            height={size}
            fill={accent}
            opacity={0.85}
          />,
        );
      }
    }
  }
  return <g>{cells}</g>;
}

function Ink({ accent, seed }: PatternProps) {
  const random = createRandom(seed);
  return (
    <g>
      {Array.from({ length: 4 }).map((_, index) => {
        const cx = 70 + random() * 170;
        const cy = 90 + index * 135 + random() * 40;
        const r = 40 + random() * 55;
        return (
          <g key={index} opacity={0.5 + random() * 0.35}>
            <path
              d={`M ${cx} ${cy - r}
                  C ${cx + r * 1.2} ${cy - r * 0.6}, ${cx + r} ${cy + r * 0.8}, ${cx + r * 0.1} ${cy + r}
                  C ${cx - r * 1.1} ${cy + r * 0.9}, ${cx - r * 1.2} ${cy - r * 0.5}, ${cx} ${cy - r} Z`}
              fill={accent}
            />
            <circle
              cx={cx + r * 1.1}
              cy={cy + r * 0.4}
              r={3 + random() * 5}
              fill={accent}
            />
          </g>
        );
      })}
    </g>
  );
}

function Sunset({ accent }: PatternProps) {
  const bands = [0.85, 0.6, 0.42, 0.3, 0.2, 0.12];
  return (
    <g>
      {bands.map((opacity, index) => (
        <rect
          key={index}
          x={0}
          y={360 + index * 44}
          width={300}
          height={44}
          fill={accent}
          opacity={opacity}
        />
      ))}
      <circle cx={196} cy={318} r={54} fill={accent} opacity={0.9} />
    </g>
  );
}

function Linen({ base, accent }: PatternProps) {
  const lines: ReactElement[] = [];
  for (let index = 0; index < 70; index += 1) {
    const y = index * 9;
    lines.push(
      <line
        key={`h-${index}`}
        x1={0}
        y1={y}
        x2={300}
        y2={y}
        stroke={mix(accent, base, 0.35)}
        strokeWidth={1.1}
        opacity={0.35}
      />,
    );
  }
  for (let index = 0; index < 40; index += 1) {
    const x = index * 8;
    lines.push(
      <line
        key={`v-${index}`}
        x1={x}
        y1={0}
        x2={x}
        y2={620}
        stroke={mix(accent, base, 0.15)}
        strokeWidth={0.8}
        opacity={0.25}
      />,
    );
  }
  return <g>{lines}</g>;
}

function Orbit({ accent, base }: PatternProps) {
  return (
    <g fill="none">
      <circle
        cx={150}
        cy={310}
        r={190}
        stroke={accent}
        strokeWidth={1.6}
        opacity={0.8}
      />
      <circle
        cx={150}
        cy={310}
        r={252}
        stroke={mix(accent, base, 0.4)}
        strokeWidth={1.2}
        opacity={0.5}
      />
      <circle cx={150} cy={120} r={5} fill={accent} />
    </g>
  );
}

function PatternLayer(props: PatternProps) {
  switch (props.pattern) {
    case "terrazzo":
      return <Terrazzo {...props} />;
    case "marble":
      return <Marble {...props} />;
    case "gradient":
      return null;
    case "botanical":
      return <Botanical {...props} />;
    case "waves":
      return <Waves {...props} />;
    case "arcs":
      return <Arcs {...props} />;
    case "grid":
      return <Grid {...props} />;
    case "checker":
      return <Checker {...props} />;
    case "ink":
      return <Ink {...props} />;
    case "sunset":
      return <Sunset {...props} />;
    case "linen":
      return <Linen {...props} />;
    case "orbit":
      return <Orbit {...props} />;
    default:
      return null;
  }
}

/* --------------------------------- component ------------------------------- */

export function CaseArtwork({
  pattern,
  base,
  accent,
  transparent = false,
  finish = "glossy",
  className,
}: CaseArtworkProps) {
  // Per-instance ids: the same product can render twice on a page, and the
  // transparent variant shares pattern+colours with the opaque one while its
  // gradients differ. Strip React's punctuation so url(#…) resolves literally.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = `ca-${uid}`;
  const seed = hashString(`${pattern}${base}${accent}`);

  const bodyFill = transparent ? alpha("#FFFFFF", 0.72) : base;
  const edgeStroke = transparent ? alpha("#FFFFFF", 0.95) : alpha("#000000", 0.1);
  const cameraFill = transparent
    ? alpha("#FFFFFF", 0.55)
    : mix(base, "#000000", 0.12);
  const lensFill = transparent ? alpha("#1B1B1A", 0.35) : mix(accent, "#000000", 0.55);

  // Matte diffuses the studio light; glossy keeps the sharper highlight.
  const sheen = finish === "matte"
    ? { highlight: 0.18, middle: 0.02, shade: 0.05, edge: 0.1 }
    : { highlight: 0.42, middle: 0.06, shade: 0.02, edge: 0.16 };

  return (
    <svg
      viewBox="0 0 300 620"
      role="presentation"
      aria-hidden="true"
      className={cn("h-full w-full", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect x="10" y="10" width="280" height="600" rx="46" />
        </clipPath>

        <linearGradient id={`${id}-gradient`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={base} />
          <stop offset="55%" stopColor={mix(base, accent, 0.55)} />
          <stop offset="100%" stopColor={accent} />
        </linearGradient>

        <linearGradient id={`${id}-sunset`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mix(base, "#FFFFFF", 0.25)} />
          <stop offset="100%" stopColor={base} />
        </linearGradient>

        {/* Soft top-left light and bottom-right shade across the shell. */}
        <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={sheen.highlight} />
          <stop offset="38%" stopColor="#FFFFFF" stopOpacity={sheen.middle} />
          <stop offset="62%" stopColor="#000000" stopOpacity={sheen.shade} />
          <stop offset="100%" stopColor="#000000" stopOpacity={sheen.edge} />
        </linearGradient>

        <radialGradient id={`${id}-lens`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={mix(lensFill, "#FFFFFF", 0.55)} />
          <stop offset="45%" stopColor={lensFill} />
          <stop offset="100%" stopColor={mix(lensFill, "#000000", 0.6)} />
        </radialGradient>

        <filter id={`${id}-shadow`} x="-25%" y="-15%" width="150%" height="135%">
          <feDropShadow
            dx="0"
            dy="16"
            stdDeviation="16"
            floodColor="#1e1e1c"
            floodOpacity="0.16"
          />
        </filter>
      </defs>

      <g filter={`url(#${id}-shadow)`}>
        {/* Shell body */}
        <rect
          x="10"
          y="10"
          width="280"
          height="600"
          rx="46"
          fill={bodyFill}
          stroke={edgeStroke}
          strokeWidth="1.5"
        />

        <g clipPath={`url(#${id}-clip)`}>
          {/* Artwork */}
          <g opacity={transparent ? 0.0 : 1}>
            {pattern === "gradient" ? (
              <>
                <rect width="300" height="620" fill={base} />
                <rect
                  width="300"
                  height="620"
                  fill={`url(#${id}-gradient)`}
                  opacity={transparent ? 0.06 : 1}
                />
              </>
            ) : pattern === "sunset" ? (
              <>
                <rect width="300" height="620" fill={base} />
                <rect
                  width="300"
                  height="620"
                  fill={`url(#${id}-sunset)`}
                  opacity={0.9}
                />
                <Sunset
                  pattern={pattern}
                  base={base}
                  accent={accent}
                  seed={seed}
                />
              </>
            ) : (
              <PatternLayer
                pattern={pattern}
                base={base}
                accent={accent}
                seed={seed}
              />
            )}
          </g>

          {/* Light pass */}
          <rect width="300" height="620" fill={`url(#${id}-light)`} />

          {/* Camera module */}
          <g>
            <rect
              x="26"
              y="26"
              width="112"
              height="112"
              rx="32"
              fill={cameraFill}
              stroke={alpha("#000000", transparent ? 0.08 : 0.12)}
              strokeWidth="1"
            />
            <circle cx="56" cy="56" r="15" fill={`url(#${id}-lens)`} />
            <circle cx="56" cy="56" r="15" fill="none" stroke={alpha("#FFFFFF", 0.28)} />
            <circle cx="56" cy="56" r="5" fill={alpha("#FFFFFF", 0.16)} />
            <circle cx="108" cy="56" r="15" fill={`url(#${id}-lens)`} />
            <circle cx="108" cy="56" r="15" fill="none" stroke={alpha("#FFFFFF", 0.28)} />
            <circle cx="108" cy="56" r="5" fill={alpha("#FFFFFF", 0.16)} />
            <circle cx="82" cy="108" r="13" fill={`url(#${id}-lens)`} />
            <circle cx="82" cy="108" r="13" fill="none" stroke={alpha("#FFFFFF", 0.28)} />
            <circle cx="118" cy="108" r="6" fill={alpha("#F2E3B8", 0.85)} />
          </g>

          {/* Button cut-outs hinted on the right edge */}
          <rect x="286" y="170" width="6" height="46" rx="3" fill={alpha("#000000", 0.1)} />
          <rect x="286" y="238" width="6" height="70" rx="3" fill={alpha("#000000", 0.1)} />

          {/* Inner rim */}
          <rect
            x="10"
            y="10"
            width="280"
            height="600"
            rx="46"
            fill="none"
            stroke={alpha("#FFFFFF", transparent ? 0.7 : 0.22)}
            strokeWidth="1.5"
          />
        </g>
      </g>
    </svg>
  );
}
