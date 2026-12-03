import Link from "next/link";
import { TrendingUp, Users, Package } from "lucide-react";

import { User } from "@/lib/db/models/user";
import { getAllProducts } from "@/lib/catalog/repository";
import { connectToDatabase } from "@/lib/db/mongoose";

export const metadata = {
  title: "Admin growth | Foldren",
  robots: { index: false, follow: false },
};

export default async function AdminGrowthPage() {
  await connectToDatabase();
  const [userCount, products] = await Promise.all([
    User.countDocuments(),
    getAllProducts(),
  ]);

  const activeProducts = products.filter((p) => p.status === "active").length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Growth</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Growth &amp; insights
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Honest, real numbers only. Pageviews, conversion and revenue will
          appear here once analytics events and orders exist. Until then, only
          counts that are actually stored are shown.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[1.5rem] border border-line bg-white p-5">
          <Users className="size-4 text-stone" strokeWidth={1.6} />
          <p className="mt-4 text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Registered accounts
          </p>
          <p className="mt-2 text-2xl font-medium text-ink">{userCount}</p>
        </div>
        <div className="rounded-[1.5rem] border border-line bg-white p-5">
          <Package className="size-4 text-stone" strokeWidth={1.6} />
          <p className="mt-4 text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Active products
          </p>
          <p className="mt-2 text-2xl font-medium text-ink">{activeProducts}</p>
        </div>
        <div className="rounded-[1.5rem] border border-line bg-white p-5">
          <TrendingUp className="size-4 text-stone" strokeWidth={1.6} />
          <p className="mt-4 text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Pageviews
          </p>
          <p className="mt-2 text-2xl font-medium text-ink">—</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Tracked via Vercel Analytics (enable in dashboard).
          </p>
        </div>
      </div>

      <section className="rounded-[1.5rem] border border-line bg-white p-5 sm:p-6">
        <h2 className="text-base font-medium tracking-[-0.02em] text-ink">
          Dashboards
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Deeper traffic, performance and Web Vitals live in Vercel. Open them
          for the full picture.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="https://vercel.com/dashboard"
            target="_blank"
            rel="noreferrer noopener"
            className="focus-ring inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary"
          >
            Vercel Analytics
          </Link>
          <Link
            href="https://vercel.com/dashboard"
            target="_blank"
            rel="noreferrer noopener"
            className="focus-ring inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary"
          >
            Speed Insights
          </Link>
        </div>
      </section>
    </div>
  );
}
