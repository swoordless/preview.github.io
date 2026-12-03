"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Check, Menu } from "lucide-react";

import { Wordmark } from "@/components/brand/wordmark";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface AdminMobileNavItem {
  href: string;
  label: string;
}

const storeLinks = [
  { label: "Back to site", href: "/" },
  { label: "Account", href: "/account" },
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
];

/**
 * Phone-sized counterpart to the storefront hero menu: a hamburger in the
 * admin header opens a left sheet with the same numbered rows. The desktop
 * sidebar in the admin layout stays as it is.
 */
export function AdminMobileNav({ items }: { items: readonly AdminMobileNavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isActive(href: string) {
    return href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="focus-ring -ml-2 flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary lg:hidden"
        aria-label="Open admin menu"
        aria-expanded={open}
      >
        <Menu className="size-5" strokeWidth={1.6} />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[88%] max-w-sm gap-0 p-0"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <SheetTitle className="sr-only">Admin menu</SheetTitle>
            <Wordmark />
            <SheetClose
              render={
                <button
                  type="button"
                  className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
                />
              }
            >
              <span className="sr-only">Close menu</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 3l10 10M13 3L3 13"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </SheetClose>
          </div>

          <nav
            className="no-scrollbar flex-1 overflow-y-auto px-5 py-6"
            aria-label="Admin mobile"
          >
            <ul className="border-t border-line">
              {items.map((item, index) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <SheetClose
                      nativeButton={false}
                      render={
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "focus-ring group flex items-center justify-between border-b border-line py-4 transition-colors",
                            active ? "text-ink" : "hover:text-brand",
                          )}
                        />
                      }
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="text-[0.6875rem] text-muted-foreground tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[1.375rem] font-medium tracking-[-0.03em] text-ink">
                          {item.label}
                        </span>
                      </span>
                      {active ? (
                        <Check
                          className="size-4 text-ink"
                          strokeWidth={1.6}
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="text-muted-foreground transition-transform duration-300 group-hover:translate-x-1"
                        >
                          →
                        </span>
                      )}
                    </SheetClose>
                  </li>
                );
              })}
            </ul>

            <p className="text-eyebrow mt-9 text-muted-foreground">Store</p>
            <div className="mt-3 space-y-0.5 border-t border-line pt-3">
              {storeLinks.map((item) => (
                <SheetClose
                  key={item.href}
                  nativeButton={false}
                  render={
                    <Link
                      href={item.href}
                      className="focus-ring flex items-center justify-between rounded-xl px-1 py-3 text-[0.9375rem] text-ink transition-colors hover:bg-secondary"
                    />
                  }
                >
                  {item.label}
                </SheetClose>
              ))}
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
