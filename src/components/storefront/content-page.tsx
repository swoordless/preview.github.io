import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ContentPageProps {
  eyebrow: string;
  title: string;
  description?: string;
  meta?: string;
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}

/**
 * Shared frame for editorial, support and legal pages. Keeps long-form pages
 * consistent without forcing every route into the same layout.
 */
export function ContentPage({
  eyebrow,
  title,
  description,
  meta,
  children,
  aside,
  className,
}: ContentPageProps) {
  return (
    <article className={cn("container-page py-12 sm:py-16 lg:py-20", className)}>
      <header className="hero-stagger max-w-3xl">
        <p className="text-eyebrow text-muted-foreground">{eyebrow}</p>
        <h1 className="mt-4 text-balance text-[clamp(2.5rem,7vw,4.5rem)] leading-[0.95] font-medium tracking-[-0.05em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-5 max-w-xl text-pretty text-[1.0625rem] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
        {meta ? (
          <p className="mt-5 text-xs text-muted-foreground">{meta}</p>
        ) : null}
      </header>

      <div
        className={cn(
          "mt-12 grid gap-12",
          aside && "lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16",
        )}
      >
        <div className="prose-forma max-w-2xl">{children}</div>
        {aside ? (
          <aside className="h-fit rounded-2xl border border-line bg-paper p-5 lg:sticky lg:top-24">
            {aside}
          </aside>
        ) : null}
      </div>
    </article>
  );
}
