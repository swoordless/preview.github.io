import type { Metadata } from "next";

import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review your Foldren cases before checkout.",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <section className="container-page py-10 sm:py-14">
      <div className="border-b border-line pb-8">
        <p className="text-eyebrow text-muted-foreground">Almost there</p>
        <h1 className="mt-3 text-[clamp(2.25rem,6vw,3.5rem)] leading-[0.98] font-medium tracking-[-0.045em] text-ink">
          Your cart
        </h1>
      </div>

      <div className="mt-8">
        <CartView />
      </div>
    </section>
  );
}
