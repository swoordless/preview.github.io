import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, PackageSearch } from "lucide-react";

import { ContentPage } from "@/components/storefront/content-page";
import { requireUser } from "@/lib/auth/session";
import { Order } from "@/lib/db/models/order";
import { connectToDatabase } from "@/lib/db/mongoose";
import { formatPrice } from "@/lib/format";
import { orderReference, paymentProviderLabel } from "@/lib/orders/reference";

export const metadata: Metadata = {
  title: "Order confirmed",
  description:
    "Your Foldren order and the payment state we are holding it in.",
  robots: { index: false, follow: false },
};

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string | string[] }>;
}) {
  const params = await searchParams;
  const orderId = Array.isArray(params.order_id) ? params.order_id[0] : params.order_id;
  const user = await requireUser("/success");

  const orders = user
    ? await (async () => {
        await connectToDatabase();
        return Order.find({ userId: user.id })
          .sort({ createdAt: -1 })
          .limit(50)
          .lean();
      })()
    : [];

  const order = orderId
    ? orders.find(
        (entry) =>
          String(entry._id) === orderId || entry.paymentReference === orderId,
      ) ?? null
    : null;

  const failed = order?.status === "failed";

  return (
    <ContentPage
      eyebrow="Order"
      title={failed ? "Payment failed." : "Order received."}
      description={
        failed
          ? "The payment did not go through, and no charge was taken. Nothing is being prepared for print while the order is failed."
          : order
            ? order.status === "refunded"
              ? "This order was refunded. The case was never prepared for print, and the money is on its way back."
              : "Payment received. Your case is being prepared for print, and we will email you the moment it ships."
            : "Thanks for ordering a case from Foldren. We could not read this order back, so nothing here is confirmed."
      }
      meta={
        order
          ? `${paymentProviderLabel(order)} · ${orderReference(order)}`
          : `Order ${orderId ?? "pending"}`
      }
    >
      {order ? (
        <div className="space-y-6">
          <p className="text-sm text-ink">
            {formatPrice(order.total)} · {order.items.length}{" "}
            {order.items.length === 1 ? "case" : "cases"}
          </p>

          {failed ? (
            <div className="rounded-2xl border border-line bg-white p-5">
              <p className="text-sm font-medium text-ink">
                The payment could not be completed.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {order.paymentError ??
                  "The payment provider did not complete the charge, and no money moved."}{" "}
                Nothing was charged, and your cart is still saved if you want to
                try again.
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/account/orders"
              className="focus-ring inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Your orders
              <ArrowUpRight className="size-4" />
            </Link>
            <Link
              href="/shop"
              className="focus-ring inline-flex h-12 items-center gap-2 rounded-full border border-line px-7 text-sm font-medium text-ink transition-colors hover:bg-secondary"
            >
              Back to the collection
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-start gap-3">
            <PackageSearch
              className="mt-0.5 size-4 shrink-0 text-stone"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-medium text-ink">
                We could not find that order.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                No order is attached to that reference, so nothing is confirmed.
                Sign in and open your orders to see where things stand.
              </p>
            </div>
          </div>
          <Link
            href="/account/orders"
            className="focus-ring mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
          >
            Your orders
          </Link>
        </div>
      )}
    </ContentPage>
  );
}
