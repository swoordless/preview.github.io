import type { ReactNode } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Receipt,
  TrendingUp,
  Tag,
} from "lucide-react";

import { SignOutButton } from "@/components/account/sign-out-button";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { Wordmark } from "@/components/brand/wordmark";
import { requireAdmin } from "@/lib/auth/session";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/products", label: "Products", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/growth", label: "Growth", icon: TrendingUp },
  { href: "/admin/discounts", label: "Discounts", icon: Tag },
  { href: "/admin/printify", label: "Printify", icon: Package },
  { href: "/admin/catalog", label: "Catalog (demo)", icon: Package },
] as const;

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <AdminMobileNav
              items={nav.map(({ href, label }) => ({ href, label }))}
            />
            <Wordmark />
            <span className="hidden rounded-full border border-line px-2.5 py-1 text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase sm:inline-flex">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:block">
              {admin.email}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[220px_1fr] lg:px-8 lg:py-10">
        <aside className="hidden lg:block">
          <nav aria-label="Admin" className="flex flex-col gap-2 lg:w-full">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="focus-ring inline-flex h-11 shrink-0 items-center gap-2.5 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary lg:w-full lg:justify-start"
                >
                  <Icon className="size-4 text-stone" strokeWidth={1.6} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-6 hidden rounded-2xl border border-line bg-white p-4 lg:block">
            <p className="text-eyebrow text-muted-foreground">Access</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Admin access is granted to accounts whose email is listed in{" "}
              <code className="font-mono text-[0.7rem] text-ink">ADMIN_EMAILS</code>.
              Customers who try to open this panel receive a 404.
            </p>
          </div>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
