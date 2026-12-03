"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { cn } from "@/lib/utils";

interface MagnetProps {
  children: ReactNode;
  className?: string;
  /** Maximum travel toward the pointer, in pixels. */
  strength?: number;
  /** How far outside the element the magnet still reacts, in pixels. */
  padding?: number;
}

/**
 * Magnetic hover, adapted from React Bits (reactbits.dev, MIT + Commons
 * Clause) to this design system: a fine pointer near the element pulls it a
 * few pixels toward the cursor, then it settles back. Touch devices, reduced
 * motion and keyboard focus are never moved.
 */
export function Magnet({
  children,
  className,
  strength = 10,
  padding = 28,
}: MagnetProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = ref.current;
      if (!element) return;

      const media = gsap.matchMedia();

      media.add(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const xTo = gsap.quickTo(element, "x", {
            duration: 0.45,
            ease: "power3.out",
          });
          const yTo = gsap.quickTo(element, "y", {
            duration: 0.45,
            ease: "power3.out",
          });

          const onMove = (event: MouseEvent) => {
            const rect = element.getBoundingClientRect();
            const offsetX = event.clientX - (rect.left + rect.width / 2);
            const offsetY = event.clientY - (rect.top + rect.height / 2);
            const reachX = rect.width / 2 + padding;
            const reachY = rect.height / 2 + padding;

            if (Math.abs(offsetX) > reachX || Math.abs(offsetY) > reachY) {
              xTo(0);
              yTo(0);
              return;
            }

            xTo(
              gsap.utils.clamp(-strength, strength, (offsetX / reachX) * strength),
            );
            yTo(
              gsap.utils.clamp(-strength, strength, (offsetY / reachY) * strength),
            );
          };

          window.addEventListener("mousemove", onMove);

          return () => window.removeEventListener("mousemove", onMove);
        },
      );
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={cn("inline-flex", className)}>
      {children}
    </div>
  );
}
