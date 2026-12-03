"use client";

import Link from "next/link";
import {
  ArrowRight,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";

import { CartLineRow } from "@/components/cart/cart-line-row";
import { useCart } from "@/components/cart/cart-provider";
import { calculateCartTotals } from "@/lib/cart/totals";
import { LOWEST_FIRST_ITEM_CENTS } from "@/lib/commerce/shipping";
import { formatPrice } from "@/lib/format";

function CartSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1.45fr_0.9fr] lg:gap-14">
      <div className="space-y-6">
        {[0, 1].map((index) => (
          <div key={index} className="flex gap-4 border-b border-line pb-6">
            <div className="size-24 shrink-0 animate-pulse rounded-xl bg-secondary" />
            <div className="flex-1 space-y-3 pt-1">
              <div className="h-3.5 w-40 animate-pulse rounded-full bg-secondary" />
              <div className="h-3 w-28 animate-pulse rounded-full bg-secondary" />
              <div className="h-8 w-24 animate-pulse rounded-full bg-secondary" />
            </div>
          </div>
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-[1.75rem] bg-secondary/70" />
    </div>
  );
}

export function CartView() {
  const {
    lines,
    itemCount,
    hydrated,
    updateQuantity,
    removeItem,
  } = useCart();

  // No address is known in the cart, so shipping cannot be priced yet. The
  // number is shown at checkout, where the destination is.
  const totals = calculateCartTotals(lines);

  if (!hydrated) return <CartSkeleton />;

  if (lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center sm:py-20">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary">
          <ShoppingBag className="size-6 text-stone" strokeWidth={1.4} />
        </span>
        <h2 className="mt-6 text-[1.5rem] font-medium tracking-[-0.03em] text-ink">
          Your cart is empty
        </h2>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
          Every case is printed after you order it. Find the one you want to
          carry.
        </p>
        <Link
          href="/shop"
          className="focus-ring mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Browse all cases
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/shop?collection=new"
          className="focus-ring mt-2 inline-flex h-11 items-center justify-center rounded-full px-5 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-secondary"
        >
          See new arrivals
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.45fr_0.9fr] lg:gap-14">
      <div>
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
          <h2 className="text-eyebrow text-muted-foreground">
            Items ({itemCount})
          </h2>
          <Link
            href="/shop"
            className="focus-ring rounded-sm text-xs font-medium text-ink underline underline-offset-4 transition-colors hover:text-muted-foreground"
          >
            Continue shopping
          </Link>
        </div>

        <ul className="divide-y divide-line">
          {lines.map((line) => (
            <CartLineRow
              key={line.id}
              line={line}
              onQuantityChange={updateQuantity}
              onRemove={removeItem}
            />
          ))}
        </ul>

        <div className="mt-8 rounded-2xl bg-secondary p-4 sm:p-5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-ink">Delivery, priced at checkout.</span>{" "}
            Cases are produced to order, then shipped to the address you give
            us. In the United States, Economy takes 4–8 business days and
            Standard 2–5. Everywhere else, Standard takes 10–30. These are
            carrier estimates, not guarantees. All prices are in USD.
          </p>
        </div>

        <ul className="mt-8 grid gap-4 text-[0.8125rem] text-muted-foreground sm:grid-cols-3">
          <li className="flex gap-2.5">
            <Truck className="mt-0.5 size-4 shrink-0 text-stone" strokeWidth={1.6} />
            <span>Tracked delivery on every order.</span>
          </li>
          <li className="flex gap-2.5">
            <RotateCcw className="mt-0.5 size-4 shrink-0 text-stone" strokeWidth={1.6} />
            <span>30-day returns on unused cases.</span>
          </li>
          <li className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-stone" strokeWidth={1.6} />
            <span>Secure checkout. We never store card details.</span>
          </li>
        </ul>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[1.75rem] border border-line bg-paper p-5 sm:p-6">
          <h2 className="text-base font-medium tracking-[-0.01em] text-ink">
            Order summary
          </h2>

          <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums text-ink">
                {formatPrice(totals.subtotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd className="text-muted-foreground">Priced from your address</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="text-muted-foreground">Not added</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <dt className="text-base font-medium text-ink">
                Total before shipping
              </dt>
              <dd className="text-base font-medium tabular-nums text-ink">
                {formatPrice(totals.total)}
              </dd>
            </div>
          </dl>

          <p className="mt-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
            Shipping is priced per item on where the parcel goes, from{" "}
            {formatPrice(LOWEST_FIRST_ITEM_CENTS)} for a first case in the United
            States. The exact amount for your address is shown at checkout,
            before you pay.
          </p>

          <Link
            href="/checkout"
            className="focus-ring mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Checkout
            <ArrowRight className="size-4" />
          </Link>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.6875rem] text-muted-foreground">
            <ShieldCheck className="size-3.5" strokeWidth={1.6} />
            Secure checkout. We never store card details.
          </p>
        </div>

        <p className="mt-4 px-1 text-xs leading-relaxed text-muted-foreground">
          Need help with an order?{" "}
          <Link
            href="/contact"
            className="focus-ring rounded-sm font-medium text-ink underline underline-offset-4"
          >
            Talk to us
          </Link>
          .
        </p>
      </aside>
    </div>
  );
}
