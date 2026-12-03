"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag, X } from "lucide-react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { CartLineRow } from "@/components/cart/cart-line-row";
import { useCart } from "@/components/cart/cart-provider";
import { calculateCartTotals } from "@/lib/cart/totals";
import { formatPrice } from "@/lib/format";

export function CartDrawer() {
  const {
    lines,
    itemCount,
    isOpen,
    openCart,
    closeCart,
    updateQuantity,
    removeItem,
  } = useCart();

  const totals = calculateCartTotals(lines);

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (open) openCart();
        else closeCart();
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full max-w-full gap-0 p-0 sm:max-w-[26.5rem]"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <SheetTitle className="text-[0.8125rem] font-medium tracking-[0.12em] uppercase">
            Your cart
            {itemCount > 0 ? (
              <span className="ml-2 text-muted-foreground">({itemCount})</span>
            ) : null}
          </SheetTitle>

          <SheetClose
            render={
              <button
                type="button"
                className="focus-ring -mr-1 flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
              />
            }
          >
            <X className="size-4" />
            <span className="sr-only">Close cart</span>
          </SheetClose>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-secondary">
              <ShoppingBag className="size-5 text-stone" strokeWidth={1.5} />
            </span>
            <p className="mt-5 text-[0.9375rem] font-medium text-ink">
              Your cart is empty
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Every case is printed after you order it. Find the one.
            </p>
            <SheetClose
              nativeButton={false}
              render={
                <Link
                  href="/shop"
                  className="focus-ring mt-6 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                />
              }
            >
              Shop all cases
            </SheetClose>
          </div>
        ) : (
          <>
            <div
              className="flex-1 overflow-y-auto overscroll-contain px-5"
            >
              <ul className="divide-y divide-line">
                {lines.map((line) => (
                  <CartLineRow
                    key={line.id}
                    line={line}
                    onQuantityChange={updateQuantity}
                    onRemove={removeItem}
                    compact
                  />
                ))}
              </ul>
            </div>

            <div className="border-t border-line bg-white px-5 pt-4 pb-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium tabular-nums text-ink">
                  {formatPrice(totals.subtotal)}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Shipping is priced per item from your address at checkout. No
                tax is added.
              </p>

              <Link
                href="/checkout"
                onClick={closeCart}
                className="focus-ring mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Checkout
                <ArrowRight className="size-4" />
              </Link>

              <Link
                href="/cart"
                onClick={closeCart}
                className="focus-ring mt-2 flex h-11 w-full items-center justify-center rounded-full text-[0.8125rem] font-medium text-ink transition-colors hover:bg-secondary"
              >
                View cart
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
