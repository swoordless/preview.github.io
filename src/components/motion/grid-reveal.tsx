"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface GridRevealProps {
  children: ReactNode;
  className?: string;
}

/**
 * Raises collection cards into place as they reach the viewport. Only cards
 * still below the fold are armed, so the first row never flashes and a page
 * restored mid-scroll stays readable. Nothing is hidden without JavaScript and
 * reduced-motion visitors keep the static grid.
 */
export function GridReveal({ children, className }: GridRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const grid = ref.current;
      if (!grid) return;

      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        for (const item of Array.from(grid.children) as HTMLElement[]) {
          if (item.getBoundingClientRect().top < window.innerHeight * 0.92) {
            continue;
          }

          gsap.from(item, {
            y: 24,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: item,
              start: "top 92%",
              once: true,
            },
          });
        }

        const refresh = () => ScrollTrigger.refresh();
        document.fonts?.ready.then(refresh).catch(() => {});
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}
