"use client";

import {
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type PointerEvent,
} from "react";

import { cn } from "@/lib/utils";

interface SpotlightProps extends ComponentPropsWithoutRef<"div"> {
  /** Radius of the light, in pixels. */
  radius?: number;
  /** Colour of the light. Keep it under ~0.18 alpha on dark surfaces. */
  color?: string;
}

/**
 * Pointer-following spotlight, adapted from React Bits (reactbits.dev,
 * MIT + Commons Clause). The light is a single masked overlay, so it never
 * touches text contrast at the bottom of a frame and it costs one paint layer
 * per surface. Mouse only; touch and reduced-motion visitors see the plain
 * artwork.
 */
export function Spotlight({
  children,
  className,
  radius = 360,
  color = "rgba(255, 255, 255, 0.16)",
  style,
  ...rest
}: SpotlightProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;

    const element = ref.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    element.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    element.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  }

  return (
    <div
      {...rest}
      ref={ref}
      onPointerMove={handlePointerMove}
      className={cn("group/spotlight relative", className)}
      style={
        {
          "--spot-radius": `${radius}px`,
          ...style,
        } as CSSProperties
      }
    >
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] opacity-0 transition-opacity duration-500 group-hover/spotlight:opacity-100"
        style={{
          background: `radial-gradient(var(--spot-radius) circle at var(--spot-x, 50%) var(--spot-y, 30%), ${color}, transparent 72%)`,
          maskImage:
            "linear-gradient(to bottom, #000 58%, transparent 88%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, #000 58%, transparent 88%)",
        }}
      />
    </div>
  );
}
