import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";

interface PriceProps {
  amount: number;
  compareAt?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "text-sm",
  md: "text-[0.95rem]",
  lg: "text-xl",
} as const;

export function Price({ amount, compareAt, className, size = "md" }: PriceProps) {
  const showCompare = typeof compareAt === "number" && compareAt > amount;

  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-medium tabular-nums tracking-tight",
          sizeClasses[size],
          showCompare && "text-destructive",
        )}
      >
        {formatPrice(amount)}
      </span>
      {showCompare ? (
        <span className="text-xs text-muted-foreground line-through tabular-nums">
          {formatPrice(compareAt)}
        </span>
      ) : null}
    </span>
  );
}
