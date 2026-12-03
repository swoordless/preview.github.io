import Link from "next/link";
import { ArrowRight, Package, ShoppingBag, Users } from "lucide-react";

import { isAdminConfigured } from "@/lib/auth/admin";
import { getProducts, getPriceBounds } from "@/lib/catalog/repository";
import { User } from "@/lib/db/models/user";
import { connectToDatabase } from "@/lib/db/mongoose";
import { formatPriceShort } from "@/lib/format";

export const metadata = {
  title: "Admin overview | Foldren",
  robots: { index: false, follow: false },
};

export default async function AdminOverviewPage() {
  await connectToDatabase();

  const [userCount, catalog, bounds] = await Promise.all([
    User.countDocuments(),
    getProducts({ perPage: 48 }),
    getPriceBounds(),
  ]);

  const activeProducts = catalog.items.filter((p) => p.status === "active").length;
  const featured = catalog.items.filter((p) => p.collections.featured).length;

  const cards = [
    {
      label: "Registered accounts",
      value: String(userCount),
      note: "Customers and admins stored in MongoDB.",
      href: "/admin/customers",
      icon: Users,
    },
    {
      label: "Active products",
      value: String(activeProducts),
      note: `${featured} featured · ${catalog.total} total in catalog.`,
      href: "/admin/products",
      icon: Package,
    },
    {
      label: "Price range",
      value: `${formatPriceShort(bounds.min)}–${formatPriceShort(bounds.max)}`,
      note: "Current catalog pricing (USD cents).",
      href: "/admin/catalog",
      icon: ShoppingBag,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Overview</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Studio dashboard
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Live counts from the configured database and the catalog repository. No
          revenue or order figures are shown here because payments are not
          enabled yet.
        </p>
      </div>

      {!isAdminConfigured() ? (
        <div
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <code className="font-mono text-xs">ADMIN_EMAILS</code> is not set. Add
          it in Vercel and redeploy to grant admin access by email allowlist.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="focus-ring group rounded-[1.5rem] border border-line bg-white p-5 transition-colors hover:border-ink/20"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-secondary">
                  <Icon className="size-4 text-stone" strokeWidth={1.6} />
                </span>
                <ArrowRight className="size-4 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5" />
              </div>
              <p className="mt-5 text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-medium tracking-[-0.03em] text-ink">
                {card.value}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {card.note}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="rounded-[1.5rem] border border-line bg-white p-5 sm:p-6">
        <h2 className="text-base font-medium tracking-[-0.02em] text-ink">
          What’s next
        </h2>
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
          <li>• Connect live checkout so orders and revenue can be tracked here.</li>
          <li>
            • Move the catalog from demo data to MongoDB documents behind{" "}
            <code className="font-mono text-xs text-ink">src/lib/catalog/repository.ts</code>{" "}
            to enable full product management.
          </li>
          <li>• Add order, support and fulfillment views once the order model exists.</li>
        </ul>
      </section>
    </div>
  );
}
