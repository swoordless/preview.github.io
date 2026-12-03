"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, ShoppingBag, Sparkles, User } from "lucide-react";

import { Wordmark } from "@/components/brand/wordmark";
import { useCart } from "@/components/cart/cart-provider";
import { AssistantSheet } from "@/components/storefront/assistant-sheet";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { PRODUCT_CATEGORIES } from "@/lib/catalog/catalog-config";
import { mainNav } from "@/lib/config/site";
import { cn } from "@/lib/utils";

import { SearchDialog } from "./search-dialog";

interface HeaderActionsProps {
  itemCount: number;
  hydrated: boolean;
  assistantEnabled: boolean;
  openCart: () => void;
  onSearch: () => void;
  onAssistant: () => void;
}

function HeaderActions({
  itemCount,
  hydrated,
  assistantEnabled,
  openCart,
  onSearch,
  onAssistant,
}: HeaderActionsProps) {
  return (
    <div className="flex items-center justify-end gap-0.5 sm:gap-1">
      {assistantEnabled ? (
        <button
          type="button"
          onClick={onAssistant}
          className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
          aria-label="Ask Foldren Assist"
          title="Ask Foldren Assist"
        >
          <Sparkles className="size-[1.15rem]" strokeWidth={1.6} />
        </button>
      ) : null}

      <button
        type="button"
        onClick={onSearch}
        className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
        aria-label="Search"
      >
        <Search className="size-[1.15rem]" strokeWidth={1.6} />
      </button>

      <Link
        href="/account"
        className="focus-ring hidden size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary sm:flex"
        aria-label="Account"
      >
        <User className="size-[1.15rem]" strokeWidth={1.6} />
      </Link>

      <button
        type="button"
        onClick={openCart}
        className="focus-ring relative -mr-1 flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
        aria-label={
          hydrated && itemCount > 0
            ? `Open cart, ${itemCount} items`
            : "Open cart"
        }
      >
        <ShoppingBag className="size-[1.15rem]" strokeWidth={1.6} />
        {hydrated && itemCount > 0 ? (
          <span className="absolute top-1 right-0.5 flex min-w-[1.15rem] items-center justify-center rounded-full bg-ink px-1 text-[0.6875rem] leading-[1.15rem] font-medium tabular-nums text-white">
            {itemCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}

export function SiteHeader({
  assistantEnabled = false,
}: {
  assistantEnabled?: boolean;
}) {
  const pathname = usePathname();
  const { itemCount, hydrated, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const actions = (
    <HeaderActions
      itemCount={itemCount}
      hydrated={hydrated}
      assistantEnabled={assistantEnabled}
      openCart={openCart}
      onSearch={() => setSearchOpen(true)}
      onAssistant={() => setAssistantOpen(true)}
    />
  );

  return (
    <>
      <header className="sticky top-0 z-40">
        <div
          className={cn(
            "relative border-b transition-[background-color,border-color,backdrop-filter] duration-300",
            scrolled
              ? "border-line bg-white/85 backdrop-blur-md supports-backdrop-filter:bg-white/75"
              : "border-line bg-white",
          )}
        >
          <div className="container-page">
            {/* Mobile / tablet: menu and wordmark on the left, actions right. */}
            <div className="grid h-16 grid-cols-[auto_1fr] items-center lg:hidden">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="focus-ring -ml-2 flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
                  aria-label="Open menu"
                  aria-expanded={mobileOpen}
                >
                  <Menu className="size-5" strokeWidth={1.6} />
                </button>

                <Wordmark />
              </div>

              <div className="flex items-center justify-end">{actions}</div>
            </div>

            {/* Desktop: wordmark left, centred nav, actions right. Nav only
                appears at lg, where there is room for it to breathe. */}
            <div className="hidden h-[4.75rem] grid-cols-[1fr_auto_1fr] items-center lg:grid">
              <Wordmark className="justify-self-start" />

              <nav
                className="flex items-center gap-8 justify-self-center"
                aria-label="Primary"
              >
                {mainNav.map((item) => {
                  const active =
                    item.href === "/shop"
                      ? pathname === "/shop"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "focus-ring group relative inline-flex min-h-11 items-center rounded-sm text-[0.8125rem] font-medium transition-colors",
                        active
                          ? "text-ink"
                          : "text-muted-foreground hover:text-ink",
                      )}
                    >
                      {item.label}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute inset-x-0 bottom-1.5 h-px origin-left bg-ink transition-transform duration-300 ease-[var(--ease-out-quint)]",
                          active
                            ? "scale-x-100"
                            : "scale-x-0 group-hover:scale-x-100",
                        )}
                      />
                    </Link>
                  );
                })}
              </nav>

              <div className="flex items-center justify-end">{actions}</div>
            </div>
          </div>

          {/* Reading progress. Rendered as a hairline so it never competes with
              the header content; static where scroll timelines are unsupported. */}
          <div
            aria-hidden="true"
            className="scroll-progress absolute inset-x-0 bottom-0 h-px bg-brand"
          />
        </div>
      </header>

      {/* Mobile navigation */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[88%] max-w-sm gap-0 p-0"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <SheetTitle className="sr-only">Menu</SheetTitle>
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
            aria-label="Mobile"
          >
            <ul className="border-t border-line">
              {[
                { label: "Shop all", href: "/shop" },
                { label: "New arrivals", href: "/shop?collection=new" },
                { label: "Best sellers", href: "/shop?collection=best-sellers" },
                { label: "About", href: "/about" },
              ].map((item, index) => (
                <li key={item.href}>
                  <SheetClose
                    nativeButton={false}
                    render={
                      <Link
                        href={item.href}
                        className="focus-ring group flex items-center justify-between border-b border-line py-4 transition-colors hover:text-brand"
                      />
                    }
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="text-[0.6875rem] text-muted-foreground tabular-nums">
                        0{index + 1}
                      </span>
                      <span className="text-[1.375rem] font-medium tracking-[-0.03em] text-ink">
                        {item.label}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-muted-foreground transition-transform duration-300 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </SheetClose>
                </li>
              ))}
            </ul>

            <p className="text-eyebrow mt-9 text-muted-foreground">
              Collections
            </p>
            <ul className="mt-3 space-y-0.5">
              {PRODUCT_CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <SheetClose
                    nativeButton={false}
                    render={
                      <Link
                        href={`/shop?category=${category.slug}`}
                        className="focus-ring flex items-center justify-between rounded-xl px-1 py-3 text-[0.9375rem] text-muted-foreground transition-colors hover:text-ink"
                      />
                    }
                  >
                    {category.name}
                  </SheetClose>
                </li>
              ))}
            </ul>

            <div className="mt-9 space-y-0.5 border-t border-line pt-6">
              {[
                { label: "Account", href: "/account" },
                { label: "Contact", href: "/contact" },
                { label: "FAQ", href: "/faq" },
              ].map((item) => (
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

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      {assistantEnabled ? (
        <AssistantSheet
          open={assistantOpen}
          onOpenChange={setAssistantOpen}
        />
      ) : null}
    </>
  );
}
