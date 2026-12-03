import { Receipt, Truck } from "lucide-react";

import { connectToDatabase } from "@/lib/db/mongoose";
import { Order } from "@/lib/db/models/order";
import { formatDate, formatPrice } from "@/lib/format";
import {
  orderReference,
  paymentProviderLabel,
} from "@/lib/orders/reference";

export const metadata = {
  title: "Admin orders | Foldren",
  robots: { index: false, follow: false },
};

const statusStyles: Record<string, string> = {
  captured: "bg-ink text-white",
  approved: "bg-secondary text-ink",
  created: "bg-secondary text-ink",
  failed: "bg-destructive/10 text-destructive",
  refunded: "bg-secondary text-muted-foreground",
};

export default async function AdminOrdersPage() {
  await connectToDatabase();

  const orders = await Order.find({})
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const revenue = orders
    .filter((order) => order.status === "captured")
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Orders</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Orders
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Every order created at checkout, newest first. Fulfilment is
          best-effort and recorded per order, so a provider failure never blocks
          a captured payment.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-line bg-white py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-secondary">
            <Receipt className="size-6 text-stone" strokeWidth={1.4} />
          </span>
          <p className="mt-5 text-sm font-medium text-ink">No orders yet</p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Orders appear here as soon as a customer completes a payment.
          </p>
        </div>
      ) : (
        <>
          <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
            <div className="bg-white p-4">
              <dt className="text-eyebrow text-muted-foreground">Orders</dt>
              <dd className="mt-2 text-lg font-medium tabular-nums text-ink">
                {orders.length}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="text-eyebrow text-muted-foreground">Captured</dt>
              <dd className="mt-2 text-lg font-medium tabular-nums text-ink">
                {orders.filter((order) => order.status === "captured").length}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="text-eyebrow text-muted-foreground">Revenue</dt>
              <dd className="mt-2 text-lg font-medium tabular-nums text-ink">
                {formatPrice(revenue)}
              </dd>
            </div>
          </dl>

          <ul className="space-y-3">
            {orders.map((order) => {
              const customer =
                order.shippingAddress?.email ?? order.payerEmail ?? "—";
              const name =
                [order.shippingAddress?.firstName, order.shippingAddress?.lastName]
                  .filter(Boolean)
                  .join(" ") || order.payerName || "—";
              // Older orders predate the current method ids, so show whatever
              // was actually recorded rather than guessing a label.
              const shippingLabel = order.shippingMethodId
                ? order.shippingMethodId.charAt(0).toUpperCase() +
                  order.shippingMethodId.slice(1)
                : null;

              return (
                <li
                  key={String(order._id)}
                  className="rounded-2xl border border-line bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">
                        {name}{" "}
                        <span className="font-normal text-muted-foreground">
                          · {customer}
                        </span>
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {paymentProviderLabel(order)} · {orderReference(order)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          statusStyles[order.status] ?? "bg-secondary text-ink"
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-sm font-medium tabular-nums text-ink">
                        {formatPrice(order.total)}
                      </span>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-muted-foreground">
                    {order.items.map((item) => (
                      <li key={`${item.slug}-${item.colorSlug}-${item.finishSlug}-${item.phoneModelId}-${item.design?.pathname ?? ""}`}>
                        {item.quantity} × {item.name} — {item.colorName}
                        {item.finishName ? `, ${item.finishName}` : null},{" "}
                        {item.phoneModelName}
                        {item.design ? (
                          <span className="ml-2 inline-flex rounded-full bg-secondary px-2 py-0.5 text-[0.6875rem] font-medium text-ink">
                            Manual artwork · {item.design.filename}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{formatDate(order.createdAt as Date)}</span>
                    {shippingLabel ? (
                      <span>
                        {shippingLabel} delivery
                        {order.shippingAddress?.country
                          ? ` · ${order.shippingAddress.country}`
                          : ""}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1.5">
                      <Truck className="size-3.5" strokeWidth={1.6} />
                      {order.gelatoStatus ?? "not dispatched"}
                    </span>
                    {order.trackingUrl ? (
                      <a
                        href={order.trackingUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="focus-ring inline-flex min-h-11 items-center rounded-sm font-medium text-ink underline underline-offset-4"
                      >
                        Tracking
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="text-xs text-muted-foreground">
            Showing up to 100 most recent orders.
          </p>
        </>
      )}
    </div>
  );
}
