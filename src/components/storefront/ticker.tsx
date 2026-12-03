import { cn } from "@/lib/utils";

interface TickerProps {
  items: readonly string[];
  className?: string;
}

function Track({
  items,
  clone = false,
}: {
  items: readonly string[];
  clone?: boolean;
}) {
  return (
    <div
      className="marquee-track flex shrink-0 items-center"
      data-clone={clone ? "true" : undefined}
      aria-hidden="true"
    >
      {items.map((item, index) => (
        <span key={`${item}-${index}`} className="flex items-center">
          <span className="px-6 text-[0.6875rem] font-medium tracking-[0.18em] whitespace-nowrap text-ink/80 uppercase sm:px-8">
            {item}
          </span>
          <span aria-hidden="true" className="size-1 rounded-full bg-brand" />
        </span>
      ))}
    </div>
  );
}

/**
 * Continuous editorial ticker. The second track is a visual clone so the loop
 * is seamless; a single screen-reader sentence carries the information once.
 */
export function Ticker({ items, className }: TickerProps) {
  return (
    <div
      className={cn(
        "marquee relative flex overflow-hidden border-y border-line bg-paper py-4",
        className,
      )}
    >
      <p className="sr-only">{items.join(". ")}.</p>
      <div className="flex w-max">
        <Track items={items} />
        <Track items={items} clone />
      </div>
    </div>
  );
}
