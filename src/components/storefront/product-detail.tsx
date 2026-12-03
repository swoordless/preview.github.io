"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, Printer, RotateCcw, Truck } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCart } from "@/components/cart/cart-provider";
import { track } from "@/lib/analytics/track";
import { Price } from "@/components/storefront/price";
import { ProductMedia } from "@/components/storefront/product-media";
import { ProductSpecs } from "@/components/storefront/product-specs";
import { cn } from "@/lib/utils";
import { MAX_LINE_QUANTITY } from "@/lib/cart/types";
import {
  getCategory,
  groupPhoneModelsByBrand,
  PHONE_MODELS,
} from "@/lib/catalog/catalog-config";
import { getProductFinish, PRODUCT_FINISHES } from "@/lib/catalog/finishes";
import type { Product, ProductFinishSlug } from "@/lib/catalog/types";
import { LOWEST_FIRST_ITEM_CENTS } from "@/lib/commerce/shipping";
import { formatPrice } from "@/lib/format";

export function ProductDetail({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem, openCart } = useCart();

  const [phoneModelId, setPhoneModelId] = useState("");
  const [finishSlug, setFinishSlug] = useState<ProductFinishSlug>("glossy");
  const [quantity, setQuantity] = useState(1);

  // No colour picker: the case is made in the product's primary palette.
  const selectedColor = product.colors[0];
  const selectedFinish = getProductFinish(finishSlug);

  const availableModels = useMemo(
    () => PHONE_MODELS.filter((model) => product.phoneModels.includes(model.id)),
    [product.phoneModels],
  );

  const modelGroups = useMemo(
    () =>
      groupPhoneModelsByBrand()
        .map((group) => ({
          ...group,
          models: group.models.filter((model) =>
            product.phoneModels.includes(model.id),
          ),
        }))
        .filter((group) => group.models.length > 0),
    [product.phoneModels],
  );

  const selectedModel = availableModels.find(
    (model) => model.id === phoneModelId,
  );

  const category = getCategory(product.category);
  const badge = product.collections.newArrival
    ? "New"
    : product.collections.bestSeller
      ? "Best seller"
      : null;

  // Fire one product_viewed per product, not per re-render (colour/model
  // changes must not inflate the count).
  const lastViewedSlug = useRef<string | null>(null);
  useEffect(() => {
    if (lastViewedSlug.current === product.slug) return;
    lastViewedSlug.current = product.slug;
    track({
      name: "product_viewed",
      productSlug: product.slug,
      priceCents: product.price,
      currency: "USD",
    });
  }, [product.slug, product.price]);

  function addToCart(openDrawer: boolean) {
    if (!selectedModel) return;

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        pattern: selectedColor.pattern ?? product.pattern,
        base: selectedColor.hex,
        accent: selectedColor.accentHex,
        transparent: product.category === "clear",
        colorSlug: selectedColor.slug,
        colorName: selectedColor.name,
        finishSlug: selectedFinish.slug,
        finishName: selectedFinish.name,
        phoneModelId: selectedModel.id,
        phoneModelName: selectedModel.name,
        unitPrice: product.price,
      },
      quantity,
    );

    if (openDrawer) openCart();
  }

  function buyNow() {
    if (!selectedModel) return;
    addToCart(false);
    router.push("/checkout");
  }

  return (
    <div className="container-page pt-6 pb-16 sm:pb-20">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              href="/"
              className="focus-ring inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-ink"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/shop"
              className="focus-ring inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-ink"
            >
              Shop
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="hero-stagger mt-6 grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 xl:gap-20">
        {/* ------------------------------------------------------------ media */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
            <ProductMedia
              product={product}
              color={selectedColor}
              finish={selectedFinish.slug}
              scale="hero"
              className="h-full w-full rounded-none"
            />

            {badge ? (
              <span className="absolute top-4 left-4 rounded-full bg-white/85 px-3 py-1 text-[0.6875rem] font-medium tracking-[0.14em] uppercase text-ink backdrop-blur-sm">
                {badge}
              </span>
            ) : null}
          </div>

          <p className="mt-3 text-[0.6875rem] leading-relaxed text-muted-foreground">
            Rendered preview. Print placement may vary slightly by device.
          </p>
        </div>

        {/* ------------------------------------------------------------ panel */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            {badge ? (
              <span className="rounded-full bg-secondary px-3 py-1 text-[0.6875rem] font-medium tracking-[0.14em] uppercase text-ink">
                {badge}
              </span>
            ) : null}
            <span className="text-eyebrow text-muted-foreground">
              {category?.name ?? "Cases"}
            </span>
          </div>

          <h1 className="mt-4 text-[clamp(2.25rem,5vw,3.5rem)] leading-[0.98] font-medium tracking-[-0.045em] text-ink">
            {product.name}
          </h1>
          <p className="mt-2 text-[1.0625rem] text-muted-foreground">
            {product.tagline}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className="text-xs text-muted-foreground">
              Printed to order
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-2.5">
            <Price
              amount={product.price}
              compareAt={product.compareAtPrice}
              size="lg"
            />
            <span className="text-xs text-muted-foreground">USD</span>
          </div>

          <p className="mt-5 max-w-lg text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          {/* device */}
          <div className="mt-8 border-t border-line pt-6">
            <div className="flex items-center justify-between">
              <label
                htmlFor="pdp-device"
                className="text-eyebrow text-muted-foreground"
              >
                Device
              </label>
              <span className="text-xs text-muted-foreground">
                {availableModels.length} models
              </span>
            </div>

            <Select
              value={phoneModelId || null}
              onValueChange={(value) =>
                setPhoneModelId(value == null ? "" : String(value))
              }
              items={availableModels.map((model) => ({
                value: model.id,
                label: model.name,
              }))}
            >
              <SelectTrigger
                id="pdp-device"
                size="lg"
                className="mt-3 w-full justify-between rounded-xl border-line bg-white px-4 text-sm"
              >
                <SelectValue placeholder="Select your phone model" />
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                {modelGroups.map((group) => (
                  <SelectGroup key={group.brand}>
                    <SelectLabel>{group.brand}</SelectLabel>
                    {group.models.map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* finish */}
          <fieldset className="mt-6 border-t border-line pt-6">
            <legend className="text-eyebrow text-muted-foreground">Finish</legend>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {PRODUCT_FINISHES.map((finish) => {
                const checked = finish.slug === finishSlug;
                return (
                  <label
                    key={finish.slug}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-4 text-sm transition-colors",
                      checked
                        ? "border-primary bg-secondary text-ink"
                        : "border-line bg-white text-muted-foreground hover:bg-secondary",
                    )}
                  >
                    <input
                      type="radio"
                      name="finish"
                      value={finish.slug}
                      checked={checked}
                      onChange={() => setFinishSlug(finish.slug)}
                      className="focus-ring size-5 shrink-0 accent-primary"
                    />
                    <span>{finish.name}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* quantity + actions */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              className="inline-flex h-12 items-center justify-between rounded-full border border-line px-1 sm:w-36"
              role="group"
              aria-label="Quantity"
            >
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1}
                className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-35"
                aria-label="Decrease quantity"
              >
                <Minus className="size-3.5" />
              </button>
              <span
                className="min-w-6 text-center text-sm font-medium tabular-nums"
                aria-live="polite"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((value) => Math.min(MAX_LINE_QUANTITY, value + 1))
                }
                disabled={quantity >= MAX_LINE_QUANTITY}
                className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-35"
                aria-label="Increase quantity"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => addToCart(true)}
              disabled={!selectedModel}
              className="focus-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:flex-1"
            >
              Add to cart
            </button>
          </div>

          <button
            type="button"
            onClick={buyNow}
            disabled={!selectedModel}
            className="focus-ring mt-2.5 inline-flex h-12 w-full items-center justify-center rounded-full border border-line bg-white px-6 text-sm font-medium text-ink transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
          >
            Buy now
          </button>

          <Link
            href={`/custom-design?product=${encodeURIComponent(product.slug)}&phoneModel=${encodeURIComponent(selectedModel?.id ?? "")}&finish=${finishSlug}&color=${encodeURIComponent(selectedColor.slug)}`}
            className="focus-ring mt-2.5 inline-flex h-12 w-full items-center justify-center rounded-full border border-line bg-white px-6 text-sm font-medium text-ink transition-colors hover:bg-secondary"
          >
            Create your own design
          </Link>

          <p className="mt-2.5 text-xs text-muted-foreground" aria-live="polite">
            {selectedModel
              ? `Made for ${selectedModel.name} in ${selectedFinish.name}.`
              : "Select your device to continue."}
          </p>

          {/* reassurance */}
          <ul className="mt-7 space-y-3 border-t border-line pt-6 text-[0.8125rem] leading-relaxed text-muted-foreground">
            <li className="flex gap-3">
              <Truck className="mt-0.5 size-4 shrink-0 text-stone" strokeWidth={1.6} />
              <span>
                <strong className="font-medium text-ink">
                  Tracked shipping from {formatPrice(LOWEST_FIRST_ITEM_CENTS)}
                </strong>{" "}
                per item, priced by destination at checkout.
              </span>
            </li>
            <li className="flex gap-3">
              <Printer className="mt-0.5 size-4 shrink-0 text-stone" strokeWidth={1.6} />
              <span>
                Made after you order. Production and delivery estimates are
                shown per destination at checkout.
              </span>
            </li>
            <li className="flex gap-3">
              <RotateCcw className="mt-0.5 size-4 shrink-0 text-stone" strokeWidth={1.6} />
              <span>30-day returns on unused cases.</span>
            </li>
          </ul>

          {/* details */}
          <h2 className="sr-only">Product details</h2>
          <Accordion multiple className="mt-8 border-t border-line">
            <AccordionItem value="details" className="border-b border-line">
              <AccordionTrigger className="py-4 text-[0.8125rem] hover:no-underline">
                Details
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
                {product.details}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="shipping" className="border-b border-line">
              <AccordionTrigger className="py-4 text-[0.8125rem] hover:no-underline">
                Shipping &amp; returns
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
                <p>
                  Delivery is priced per item by destination. In the United
                  States, Economy takes 4–8 business days and Standard 2–5
                  after production. Everywhere else, Standard takes 10–30. These
                  are carrier estimates, not guarantees. Tracking is included on
                  every order.
                </p>
                <p>
                  Unused cases can be returned within 30 days of delivery. See
                  the{" "}
                  <a href="/refund-policy" className="underline underline-offset-4 hover:text-ink">
                    refund policy
                  </a>{" "}
                  and the{" "}
                  <a href="/returns" className="underline underline-offset-4 hover:text-ink">
                    returns guide
                  </a>{" "}
                  for the full process.
                </p>
              </AccordionContent>
            </AccordionItem>

          </Accordion>
        </div>
      </div>

      <ProductSpecs />
    </div>
  );
}
