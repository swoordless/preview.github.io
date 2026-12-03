import Link from "next/link";

import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils";

/**
 * Brand mark: the wordmark set tight and heavy.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} — home`}
      className={cn(
        "focus-ring inline-flex items-start rounded-sm py-2 text-[1.0625rem] leading-none text-ink",
        className,
      )}
    >
      <span className="font-bold tracking-[-0.045em]">
        {siteConfig.wordmark}
      </span>
    </Link>
  );
}
