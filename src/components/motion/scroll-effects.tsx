"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Scroll-driven detail for the home page.
 *
 * Everything here is decorative and transform-only: media drifts a few percent
 * inside its frame, the process rule draws as the section arrives, and the
 * production steps come in once. Nothing is pinned and nothing takes over the
 * scroll, so the page reads the same at every speed.
 *
 * The whole block runs inside a `prefers-reduced-motion: no-preference` match,
 * which also means the server-rendered page stays visible when JavaScript is
 * unavailable because GSAP never applies an initial hidden state.
 */
export function ScrollEffects() {
  useGSAP(() => {
    ScrollTrigger.config({ ignoreMobileResize: true });

    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const parallaxItems = gsap.utils.toArray<HTMLElement>("[data-parallax]");

      for (const element of parallaxItems) {
        const strength = Number(element.dataset.parallax) || 0.05;
        const scope =
          element.closest<HTMLElement>("[data-parallax-scope]") ?? element;

        gsap.fromTo(
          element,
          { yPercent: -strength * 100 },
          {
            yPercent: strength * 100,
            ease: "none",
            scrollTrigger: {
              trigger: scope,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }

      const line = document.querySelector<HTMLElement>("[data-scroll-line]");

      if (line) {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger:
                line.closest<HTMLElement>("[data-scroll-line-scope]") ?? line,
              start: "top 82%",
              end: "bottom 42%",
              scrub: true,
            },
          },
        );
      }

      const groups =
        gsap.utils.toArray<HTMLElement>("[data-reveal-group]");

      for (const group of groups) {
        // If the section is already at or above its reveal line — a reload
        // half-way down the page, or a hash link — leave it visible instead of
        // waiting for a scroll it may never receive.
        if (group.getBoundingClientRect().top < window.innerHeight * 0.85) {
          continue;
        }

        gsap.from(group.children, {
          opacity: 0,
          y: 18,
          duration: 0.65,
          ease: "power3.out",
          stagger: 0.09,
          scrollTrigger: {
            trigger: group,
            start: "top 85%",
            once: true,
          },
        });
      }
    });

    const refresh = () => ScrollTrigger.refresh();

    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => {});
    const frame = requestAnimationFrame(refresh);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("load", refresh);
      media.revert();
    };
  });

  return null;
}
