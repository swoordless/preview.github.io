import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const layout = read("src/app/admin/layout.tsx");
const mobileNav = read("src/components/admin/admin-mobile-nav.tsx");
const siteHeader = read("src/components/storefront/site-header.tsx");

describe("admin mobile menu", () => {
  it("uses the same admin destinations for the sidebar and the phone menu", () => {
    for (const label of [
      "Overview",
      "Orders",
      "Products",
      "Customers",
      "Growth",
      "Discounts",
      "Printify",
      "Catalog (demo)",
    ]) {
      assert.ok(layout.includes(`label: "${label}"`), `missing sidebar item ${label}`);
    }

    assert.ok(
      layout.includes("items={nav.map(({ href, label }) => ({ href, label }))}"),
      "phone menu must receive serializable href/label pairs only",
    );
    assert.ok(!layout.includes("icon: item.icon}"), "icons must not cross the server/client boundary");
  });

  it("mirrors the hero page sheet on phones and keeps the desktop sidebar", () => {
    assert.ok(mobileNav.includes("lg:hidden"), "hamburger is phone/tablet only");
    assert.ok(mobileNav.includes('side="left"'), "opens from the left like the hero menu");
    assert.ok(
      mobileNav.includes('className="w-[88%] max-w-sm gap-0 p-0"'),
      "sheet width and padding match the hero menu",
    );
    assert.ok(
      mobileNav.includes("text-[1.375rem] font-medium tracking-[-0.03em] text-ink"),
      "numbered rows use the hero menu type scale",
    );
    assert.ok(
      mobileNav.includes("border-b border-line py-4 transition-colors"),
      "rows use the hero menu dividers and spacing",
    );
    assert.ok(mobileNav.includes("nativeButton={false}"), "rows close on navigation");
    assert.ok(mobileNav.includes('aria-label="Open admin menu"'));
    assert.ok(mobileNav.includes('aria-label="Admin mobile"'));

    assert.ok(
      layout.includes('<aside className="hidden lg:block">'),
      "sidebar stays on desktop only",
    );
    assert.ok(
      !layout.includes("overflow-x-auto"),
      "the old horizontally scrolling pill row is gone",
    );
  });

  it("keeps the hero menu markup as the reference implementation", () => {
    for (const marker of [
      'side="left"',
      'className="w-[88%] max-w-sm gap-0 p-0"',
      "text-[1.375rem] font-medium tracking-[-0.03em] text-ink",
      "border-b border-line py-4 transition-colors",
      "nativeButton={false}",
    ]) {
      assert.ok(siteHeader.includes(marker), `hero menu marker missing: ${marker}`);
      assert.ok(mobileNav.includes(marker), `admin menu marker missing: ${marker}`);
    }
  });
});
