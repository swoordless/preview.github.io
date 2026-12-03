import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check, Clock, Mail, PackageSearch } from "lucide-react";

import { ContentPage } from "@/components/storefront/content-page";
import { getSessionUser } from "@/lib/auth/session";
import { Order } from "@/lib/db/models/order";
import { connectToDatabase } from "@/lib/db/mongoose";
import { siteConfig } from "@/lib/config/site";
import { formatDate, formatPrice } from "@/lib/format";
import {
  orderReference,
  paymentProviderLabel,
} from "@/lib/orders/reference";

export const metadata: Metadata = {
  title: "Your orders",
  description:
    "Your Foldren order history, tracking links, and what to do if a parcel has not arrived or stopped updating.",
  alternates: { canonical: "/account/orders" },
  robots: { index: false, follow: true },
};

const steps = [
  "Search your inbox for the dispatch email from Foldren. It contains the carrier and tracking number.",
  "Check your spam or promotions folder — dispatch emails are often filtered there.",
  "Open the carrier link directly. Some carriers take up to 24 hours to show the first scan.",
  "If tracking has not moved for three business days, email us with the order number.",
] as const;

const statusLabel: Record<string, string> = {
  captured: "Paid",
  approved: "Processing",
  created: "Pending",
  failed: "Payment failed",
  refunded: "Refunded",
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string | string[]; pending?: string | string[] }>;
}) {
  const params = await searchParams;
  const paidOrderId = Array.isArray(params.paid) ? params.paid[0] : params.paid;
  const pendingOrderId = Array.isArray(params.pending)
    ? params.pending[0]
    : params.pending;

  const user = await getSessionUser();

  const orders = user
    ? await (async () => {
        await connectToDatabase();
        return Order.find({ userId: user.id })
          .sort({ createdAt: -1 })
          .limit(50)
          .lean();
      })()
    : [];

  // A query parameter must never announce a payment on its own: the id has to
  // match an order in this account. `paid` is only set when settlement already
  // succeeded, but the status is read back from the database either way.
  const acknowledgedId = paidOrderId ?? pendingOrderId;
  const acknowledgedOrder = acknowledgedId
    ? orders.find((order) => String(order._id) === acknowledgedId)
    : undefined;
  const acknowledgedPaid = acknowledgedOrder?.status === "captured";

  return (
    <ContentPage
      eyebrow="Orders"
      title={user ? "Your orders." : "Where is my case?"}
      description={
        user
          ? "Everything you have ordered from Foldren, with the status and tracking link for each one."
          : "Tracking is emailed as soon as your parcel leaves production. Sign in to see every order you have placed."
      }
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Need a human?</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Email the studio with your order number. We reply within one business
            day, Monday to Friday.
          </p>
          <a
            href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Order tracking")}&body=${encodeURIComponent("Order number:\n\nDevice model:\n\nWhat is happening:\n")}`}
            className="focus-ring mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground no-underline transition-colors hover:bg-primary/90"
          >
            Email about an order
            <ArrowUpRight className="size-3.5" />
          </a>
          <div className="mt-5 border-t border-line pt-4">
            <Link
              href="/shipping"
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium text-ink no-underline"
            >
              Shipping windows and rates
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </>
      }
    >
      {user ? (
        <>
          <h2>Order history</h2>
          {acknowledgedOrder ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-3 rounded-2xl border border-line bg-paper p-4"
            >
              {acknowledgedPaid ? (
                <Check
                  className="mt-0.5 size-4 shrink-0 text-stone"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              ) : (
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-stone"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="text-sm font-medium text-ink">
                  {acknowledgedPaid
                    ? "Payment received"
                    : "Payment received — confirming"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {acknowledgedPaid
                    ? "Your order is confirmed and is being prepared for print."
                    : "Stripe has taken the payment and the order is still clearing. It stays Pending until that finishes — there is no need to pay again."}
                </p>
              </div>
            </div>
          ) : null}
          {orders.length === 0 ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
              <PackageSearch
                className="mt-0.5 size-4 shrink-0 text-stone"
                strokeWidth={1.6}
              />
              <div>
                <p className="text-sm font-medium text-ink">No orders yet</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  When you complete a purchase it appears here with its status
                  and tracking link.{" "}
                  <Link href="/shop">Browse the collection</Link>.
                </p>
              </div>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {orders.map((order) => (
                <li
                  key={String(order._id)}
                  className="rounded-2xl border border-line bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {formatDate(order.createdAt as Date)}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {paymentProviderLabel(order)} · {orderReference(order)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-ink">
                        {statusLabel[order.status] ?? order.status}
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

                  {order.trackingUrl ? (
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="focus-ring mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium text-ink no-underline"
                    >
                      Track this parcel
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Tracking is added here and emailed as soon as the parcel
                      leaves production.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <h2>Find your tracking link</h2>
          <ol>
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
            <PackageSearch
              className="mt-0.5 size-4 shrink-0 text-stone"
              strokeWidth={1.6}
            />
            <div>
              <p className="text-sm font-medium text-ink">
                Every order is in your account
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                <Link href="/account?next=%2Faccount%2Forders">Sign in</Link> to
                see your order history and tracking links in one place.
              </p>
            </div>
          </div>
        </>
      )}

      <h2>If tracking has stopped</h2>
      <p>
        Carriers occasionally miss scans, especially when a parcel changes hands
        between regions. A gap of one or two business days is normal. If there has
        been no movement for three business days, or the carrier marks the parcel
        as delivered when it is not, email us. We will open a trace with the
        production facility and carrier.
      </p>

      <h2>Wrong or incomplete address</h2>
      <p>
        Contact us immediately. If the order has not entered production, we can
        usually correct the address. Once dispatched, a change may not be
        possible; if the parcel is returned to the production facility, we will
        contact you about reshipping. Reshipping charges may apply when the
        address was entered incorrectly.
      </p>

      <h2>Damaged on arrival</h2>
      <p>
        Email us within 7 days with photos of the case and the packaging. We will
        arrange a replacement or refund at no cost. The{" "}
        <Link href="/returns">returns policy</Link> covers the full process.
      </p>

      <h2>Still stuck?</h2>
      <p>
        Email{" "}
        <a href={`mailto:${siteConfig.supportEmail}`}>
          {siteConfig.supportEmail}
        </a>{" "}
        with your order number. If you do not have it, tell us the email address
        used at checkout and the device model, and we will find the order.{" "}
        <Mail className="inline size-3.5 align-[-2px] text-stone" strokeWidth={1.6} />
      </p>
    </ContentPage>
  );
}
