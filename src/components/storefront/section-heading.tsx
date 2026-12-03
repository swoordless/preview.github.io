import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: { label: string; href: string };
  /** Index shown in the left rail, e.g. "02". */
  index?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  index,
  align = "left",
  className,
}: SectionHeadingProps) {
  if (align === "center") {
    return (
      <div
        className={cn(
          "flex flex-col items-center gap-4 text-center",
          className,
        )}
      >
        {eyebrow ? (
          <p className="text-eyebrow text-muted-foreground">{eyebrow}</p>
        ) : null}
        <h2 className="text-balance text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.02] font-medium tracking-[-0.04em] text-ink">
          {title}
        </h2>
        {description ? (
          <p className="max-w-xl text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
        {action ? (
          <Link
            href={action.href}
            className="focus-ring group mt-2 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line px-4 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-secondary"
          >
            {action.label}
            <span
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            >
              →
            </span>
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn("border-t border-line pt-6", className)}>
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-3">
          <p className="text-eyebrow flex items-baseline gap-3 text-muted-foreground">
            {index ? <span className="tabular-nums">{index}</span> : null}
            <span className="text-muted-foreground">{eyebrow ?? "Foldren"}</span>
          </p>
        </div>

        <div className="lg:col-span-9">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-balance text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.02] font-medium tracking-[-0.04em] text-ink">
                {title}
              </h2>
              {description ? (
                <p className="mt-4 max-w-xl text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>

            {action ? (
              <Link
                href={action.href}
                className="focus-ring group inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border border-line px-4 text-[0.8125rem] font-medium text-ink transition-colors hover:border-ink/25 hover:bg-secondary sm:self-auto"
              >
                {action.label}
                <span
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                >
                  →
                </span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
