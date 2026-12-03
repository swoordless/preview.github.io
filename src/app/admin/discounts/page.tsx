import { DiscountsManager } from "@/components/admin/discounts-manager";
import { listDiscounts } from "@/lib/discounts/repository";

export const metadata = {
  title: "Admin discounts | Foldren",
  robots: { index: false, follow: false },
};

export default async function AdminDiscountsPage() {
  const discounts = await listDiscounts();
  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Discounts</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Discount codes
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Create percent or fixed-amount codes with optional minimum order,
          usage limits and expiry. Redemption at checkout will be wired when
          payments go live.
        </p>
      </div>
      <DiscountsManager initial={discounts} />
    </div>
  );
}
