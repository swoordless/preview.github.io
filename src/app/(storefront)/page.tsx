import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Globe2,
  Printer,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import { Magnet } from "@/components/motion/magnet";
import { Reveal } from "@/components/motion/reveal";
import { ScrollEffects } from "@/components/motion/scroll-effects";
import { Spotlight } from "@/components/motion/spotlight";
import { CaseArtwork } from "@/components/storefront/case-artwork";
import { Price } from "@/components/storefront/price";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductMedia } from "@/components/storefront/product-media";
import { ProductRail } from "@/components/storefront/product-rail";
import { SectionHeading } from "@/components/storefront/section-heading";
import { Ticker } from "@/components/storefront/ticker";
import { PHONE_MODELS, PRODUCT_CATEGORIES, getCategory } from "@/lib/catalog/catalog-config";
import {
  getFeaturedProducts,
  getNewArrivals,
  getProducts,
} from "@/lib/catalog/repository";
import { trustPoints } from "@/lib/config/site";
import { cn } from "@/lib/utils";

const trustIcons = [Printer, Globe2, RotateCcw, ShieldCheck] as const;

const tickerItems = [
  "Printed to order",
  "Made after you order",
  "30-day returns",
  "Tracked delivery",
] as const;

const processSteps = [
  {
    title: "You choose",
    description:
      "Pick a design, a colourway and your exact device. Nothing is produced until the order lands.",
  },
  {
    title: "We print",
    description:
      "Your case is produced to order after checkout. The current production estimate is shown before you pay.",
  },
  {
    title: "It ships",
    description:
      "Tracked delivery, 4–8 business days in the US by Economy and 2–5 by Standard. Everywhere else, 10–30.",
  },
] as const;

const heroFacts = [
  { label: "Shipping", value: "From $4.39" },
  { label: "Returns", value: "30 days" },
  { label: "Production", value: "Made to order" },
] as const;

const popularModelIds = [
  "iphone-18-pro-max",
  "iphone-17-pro",
  "iphone-16-pro",
  "iphone-16",
  "galaxy-s26-ultra",
  "galaxy-s25",
  "galaxy-s24-ultra",
  "galaxy-s23",
] as const;

function lineDelay(ms: number): CSSProperties {
  return { "--line-delay": `${ms}ms` } as CSSProperties;
}

export default async function HomePage() {
  const [featured, newArrivals, categoryTiles, catalogue] = await Promise.all([
    getFeaturedProducts(4),
    getNewArrivals(4),
    Promise.all(
      PRODUCT_CATEGORIES.map(async (category) => {
        const { items, total } = await getProducts({
          category: category.slug,
          perPage: 1,
        });
        return { category, product: items[0], total };
      }),
    ),
    getProducts({ perPage: 48 }),
  ]);

  const hero = featured[0];
  const designCount = catalogue.total;
  const deviceCount = PHONE_MODELS.length;
  const popularModels = popularModelIds
    .map((id) => PHONE_MODELS.find((model) => model.id === id))
    .filter((model) => model !== undefined);

  return (
    <>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden border-b border-line">
        <span
          aria-hidden="true"
          className="text-outline pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 select-none text-[30vw] leading-none font-bold tracking-[-0.045em] lg:-bottom-16 lg:text-[18vw]"
        >
          Foldren.
        </span>

        <div className="container-page relative grid gap-14 pt-10 pb-20 sm:pt-14 lg:grid-cols-12 lg:items-end lg:gap-6 lg:pt-20 lg:pb-24">
          <div className="lg:col-span-7">
            <p className="text-eyebrow flex items-center gap-2.5 text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-brand"
              />
              Made to order · Tracked delivery
            </p>

            <h1 className="mt-6 text-[clamp(3.5rem,10.5vw,8rem)] leading-[0.88] font-medium tracking-[-0.06em] text-ink">
              <span className="hero-line">
                <span style={lineDelay(60)}>Cases,</span>
              </span>
              <span className="hero-line">
                <span
                  className="font-editorial font-normal tracking-[-0.035em]"
                  style={lineDelay(180)}
                >
                  considered.
                </span>
              </span>
            </h1>

            <p className="mt-7 max-w-md animate-fade-up text-pretty text-[1.0625rem] leading-[1.65] text-muted-foreground [animation-delay:320ms]">
              Precision-printed shells for the phone you use every day. Designed
              slowly, produced one at a time, and shipped with tracking to the
              countries we serve.
            </p>

            <div className="mt-9 flex animate-fade-up flex-col gap-4 [animation-delay:420ms] sm:flex-row sm:items-center">
              <Magnet className="w-full sm:w-auto">
                <Link
                  href="/shop"
                  className="focus-ring group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
                >
                  Shop all cases
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </Link>
              </Magnet>
              <Link
                href="/shop?collection=new"
                className="focus-ring group inline-flex h-12 items-center justify-center gap-2 rounded-full px-2 text-sm font-medium text-ink transition-colors hover:text-brand sm:px-3"
              >
                <span className="border-b border-ink/25 pb-0.5 transition-colors group-hover:border-brand">
                  Explore new arrivals
                </span>
                <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-line border-t border-line pt-5">
              {heroFacts.map((fact) => (
                <div key={fact.label} className="px-4 first:pl-0">
                  <dt className="text-eyebrow text-muted-foreground">
                    {fact.label}
                  </dt>
                  <dd className="mt-2 text-[0.8125rem] font-medium text-ink">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5">
            {hero ? (
              <div className="relative mx-auto w-full max-w-[29rem] animate-fade-in [animation-delay:200ms] lg:mr-0">
                <div className="absolute top-0 -left-8 hidden h-full lg:block">
                  <div data-parallax="-0.03" className="h-full">
                    <span className="text-eyebrow [writing-mode:vertical-rl] rotate-180 text-muted-foreground">
                      001 — The considered shell
                    </span>
                  </div>
                </div>

                <div
                  data-parallax-scope
                  className="relative aspect-[4/5] overflow-hidden bg-secondary"
                >
                  <div
                    data-parallax="0.045"
                    className="absolute -top-[6%] left-0 h-[112%] w-full"
                  >
                    <ProductMedia
                      product={hero}
                      scale="hero"
                      className="h-full w-full rounded-none"
                    />
                  </div>
                  <span className="absolute top-4 right-4 bg-white/90 px-2.5 py-1 text-[0.6875rem] font-medium tracking-[0.14em] text-ink uppercase backdrop-blur-sm">
                    {getCategory(hero.category)?.name ?? "Case"}
                  </span>
                </div>

                <div className="absolute right-4 -bottom-6 left-4 border border-line bg-white p-4 shadow-[0_20px_50px_rgba(20,19,17,0.12)] sm:right-auto sm:w-[18rem]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-eyebrow text-muted-foreground">
                        Featured
                      </p>
                      <p className="mt-1.5 truncate text-sm font-medium text-ink">
                        {hero.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {hero.tagline}
                      </p>
                    </div>
                    <Link
                      href={`/products/${hero.slug}`}
                      aria-label={`View ${hero.name}`}
                      className="focus-ring flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-transform hover:scale-105"
                    >
                      <ArrowUpRight className="size-4" />
                    </Link>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-3 border-t border-line pt-3">
                    <Price amount={hero.price} size="sm" />
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <Ticker items={tickerItems} />

      {/* ----------------------------------------------------------- featured */}
      <section className="container-page py-20 sm:py-24 lg:py-28">
        <SectionHeading
          index="02"
          eyebrow="The collection"
          title={
            <>
              A small collection,
              <br className="hidden sm:block" /> considered in full.
            </>
          }
          description={`${designCount} designs, one shell. Each colourway is printed edge to edge and checked by hand before it leaves the studio.`}
          action={{ label: "Shop all cases", href: "/shop" }}
        />

        {featured.length > 0 ? (
          <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <Reveal>
                <ProductCard product={featured[0]} large />
              </Reveal>
            </div>

            <div className="lg:col-span-7">
              <div className="border-t border-line">
                {featured.slice(1).map((product, index) => (
                  <Reveal key={product.id} delay={index * 90}>
                    <Link
                      href={`/products/${product.slug}`}
                      className="focus-ring group flex items-center gap-5 border-b border-line py-5"
                    >
                      <div className="relative aspect-square w-20 shrink-0 overflow-hidden bg-secondary sm:w-24">
                        <ProductMedia
                          product={product}
                          className="h-full w-full rounded-none"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-eyebrow text-muted-foreground tabular-nums">
                          0{index + 2}
                        </p>
                        <h3 className="mt-1 truncate text-lg font-medium tracking-[-0.02em] text-ink">
                          {product.name}
                        </h3>
                        <p className="mt-0.5 truncate text-[0.8125rem] text-muted-foreground">
                          {product.tagline}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <Price amount={product.price} size="sm" />
                        <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>

              <Reveal delay={300}>
                <p className="mt-6 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
                  Every design is produced for all {deviceCount} supported devices. Choose
                  your model on the product page and the print is cut to fit.
                </p>
              </Reveal>
            </div>
          </div>
        ) : null}
      </section>

      {/* --------------------------------------------------------- categories */}
      <section className="border-y border-line bg-paper py-20 sm:py-24 lg:py-28">
        <div className="container-page">
          <SectionHeading
            index="03"
            eyebrow="By mood"
            title="Find the surface that fits."
            description="Start with a feeling rather than a filter. Every category is small on purpose."
          />

          <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-12 lg:gap-4">
            {categoryTiles.map(({ category, product, total }, index) => {
              if (!product) return null;

              const wide = index < 2;

              return (
                <Reveal
                  key={category.slug}
                  delay={index * 70}
                  className={cn(
                    "col-span-1",
                    wide && "col-span-2 lg:col-span-6",
                    !wide && "lg:col-span-4",
                    index === 4 && "col-span-2",
                  )}
                >
                  <Link
                    href={`/shop?category=${category.slug}`}
                    data-parallax-scope
                    className={cn(
                      "focus-ring group relative block overflow-hidden bg-secondary",
                      wide
                        ? "aspect-[16/10]"
                        : index === 4
                          ? "aspect-[16/10] lg:aspect-[4/5]"
                          : "aspect-[4/5]",
                    )}
                  >
                    <div className="absolute inset-0 transition-transform duration-[900ms] ease-[var(--ease-out-quint)] group-hover:scale-[1.04]">
                      <div
                        data-parallax="0.04"
                        className="absolute -top-[6%] left-0 h-[112%] w-full"
                      >
                        <ProductMedia
                          product={product}
                          className="h-full w-full rounded-none"
                        />
                      </div>
                    </div>

                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
                    />

                    <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
                      <span className="bg-ink/70 px-2 py-1 text-[0.6875rem] font-medium tracking-[0.16em] text-white uppercase tabular-nums backdrop-blur-sm">
                        0{index + 1}
                      </span>
                      <span className="bg-ink/70 px-2 py-1 text-[0.6875rem] font-medium tracking-[0.16em] text-white uppercase backdrop-blur-sm">
                        {total} {total === 1 ? "design" : "designs"}
                      </span>
                    </div>

                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
                      <div>
                        <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-white/80 uppercase">
                          Collection
                        </p>
                        <p className="mt-1 text-[clamp(1.375rem,2.4vw,2rem)] leading-none font-medium tracking-[-0.03em] text-white">
                          {category.name}
                        </p>
                      </div>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/40 text-white transition-colors group-hover:border-white group-hover:bg-white group-hover:text-ink">
                        <ArrowUpRight className="size-4" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ studio */}
      <section className="container-page py-20 sm:py-24 lg:py-28">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <p className="text-eyebrow flex items-baseline gap-3 text-muted-foreground">
              <span className="tabular-nums">01</span>
              <span>Studio note</span>
            </p>
          </div>

          <div className="lg:col-span-9">
            <Reveal>
              <blockquote className="max-w-4xl">
                <p className="text-balance font-editorial text-[clamp(2rem,5vw,4.25rem)] leading-[1.02] text-ink">
                  “A case should protect the phone without hiding the design
                  that made you buy it.”
                </p>
                <footer className="text-eyebrow mt-8 text-muted-foreground">
                  Foldren studio note
                </footer>
              </blockquote>
            </Reveal>

            <Reveal delay={120} className="mt-10 max-w-xl">
              <p className="text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                We keep the collection small on purpose. Fewer surfaces, each one
                printed properly, means nothing is produced that nobody asked
                for. The result is a case that looks considered because it was.
              </p>
              <Link
                href="/about"
                className="focus-ring group mt-6 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-ink"
              >
                <span className="border-b border-ink/25 pb-0.5 transition-colors group-hover:border-brand">
                  Read the studio story
                </span>
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </Reveal>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
          {trustPoints.map((point, index) => {
            const Icon = trustIcons[index];
            return (
              <Reveal key={point.title} delay={index * 70} className="bg-white">
                <div className="h-full p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <Icon className="size-4 text-stone" strokeWidth={1.6} />
                    <span className="text-[0.6875rem] text-muted-foreground tabular-nums">
                      0{index + 1}
                    </span>
                  </div>
                  <p className="mt-6 text-[0.8125rem] font-medium text-ink">
                    {point.title}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {point.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* --------------------------------------------------------- production */}
      <section className="bg-ink py-20 text-white sm:py-24 lg:py-28">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <Reveal>
                <Spotlight
                  data-parallax-scope
                  radius={420}
                  className="aspect-[4/5] overflow-hidden bg-[radial-gradient(circle_at_50%_32%,#2b2b28,#141311_72%)]"
                >
                  <div className="absolute inset-0 flex items-center justify-center p-10 sm:p-14">
                    <div
                      data-parallax="0.045"
                      className="flex h-full w-full items-center justify-center"
                    >
                      <CaseArtwork
                        pattern="orbit"
                        base="#F4F1EA"
                        accent="#2B2B29"
                        className="h-full w-auto drop-shadow-[0_30px_60px_rgba(0,0,0,0.55)]"
                      />
                    </div>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-5">
                    <p className="text-[0.6875rem] tracking-[0.14em] text-white/60 uppercase">
                      Orbit · Bone
                    </p>
                    <p className="text-[0.6875rem] tracking-[0.14em] text-white/60 uppercase">
                      Edge-to-edge print
                    </p>
                  </div>
                </Spotlight>
              </Reveal>
            </div>

            <div className="lg:col-span-7 lg:pl-6">
              <p className="text-eyebrow flex items-baseline gap-3 text-white/75">
                <span className="tabular-nums">04</span>
                <span>How it&apos;s made</span>
              </p>
              <h2 className="mt-5 max-w-2xl text-balance text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] font-medium tracking-[-0.045em]">
                Nothing is printed until you ask for it.
              </h2>
              <p className="mt-6 max-w-md text-pretty text-[0.9375rem] leading-relaxed text-white/65">
                No warehouse full of unsold cases. Each order is produced on
                demand, checked and sent directly to you. The production and
                delivery estimates for your address are shown at checkout.
              </p>

              <div className="relative mt-10" data-scroll-line-scope>
                <span
                  aria-hidden="true"
                  data-scroll-line
                  className="absolute inset-x-0 top-0 z-10 h-px origin-left bg-white/45"
                />
                <ol
                  data-reveal-group
                  className="grid gap-px border border-white/12 bg-white/12 sm:grid-cols-3"
                >
                  {processSteps.map((step, index) => (
                    <li key={step.title} className="bg-ink p-5">
                      <span className="text-[0.6875rem] text-white/60 tabular-nums">
                        0{index + 1}
                      </span>
                      <p className="mt-5 text-sm font-medium text-white">
                        {step.title}
                      </p>
                      <p className="mt-2 text-[0.8125rem] leading-relaxed text-white/60">
                        {step.description}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <Link
                href="/about#production"
                className="focus-ring group mt-8 inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-5 text-[0.8125rem] font-medium text-white transition-colors hover:bg-white/10"
              >
                Our production
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- new arrivals */}
      <section className="container-page pt-20 pb-8 sm:pt-24 sm:pb-10 lg:pt-28 lg:pb-12">
        <SectionHeading
          index="05"
          eyebrow="Just added"
          title="New arrivals"
          description="The latest additions to the collection, printed in small batches as they are ordered."
          action={{ label: "See all new", href: "/shop?collection=new" }}
        />
        <Reveal className="mt-12">
          <ProductRail products={newArrivals} label="New arrivals" />
        </Reveal>
      </section>

      {/* ------------------------------------------------------ custom design */}
      <section className="container-page pb-20 sm:pb-24 lg:pb-28">
        <Reveal>
          <SectionHeading
            index="06"
            eyebrow="DESIGN YOURS"
            title="Customize your own"
            description="Make it yours. Upload your design and create a phone case that reflects your style."
            action={{ label: "Create your own", href: "/custom-design" }}
          />
        </Reveal>
      </section>

      {/* ------------------------------------------------------- device finder */}
      <section className="container-page pb-20 sm:pb-24 lg:pb-28">
        <div className="grid gap-8 border-t border-line pt-8 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <p className="text-eyebrow flex items-baseline gap-3 text-muted-foreground">
              <span className="tabular-nums">07</span>
              <span>Shop by device</span>
            </p>
          </div>

          <div className="lg:col-span-9">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-md">
                <h2 className="text-balance text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.02] font-medium tracking-[-0.04em] text-ink">
                  Made for the phone in your hand.
                </h2>
                <p className="mt-4 text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                  Choose your model to see every design available for it. New
                  devices are added as they launch.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[26rem] lg:shrink-0 lg:grid-cols-2">
                {popularModels.map((model) => (
                  <Link
                    key={model.id}
                    href={`/shop?phone=${model.id}`}
                    className="focus-ring flex h-11 items-center justify-center rounded-full border border-line bg-white px-3 text-center text-xs font-medium text-ink transition-colors hover:border-ink/25 hover:bg-secondary"
                  >
                    {model.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                iPhone · Galaxy — {deviceCount} devices supported
              </p>
              <Link
                href="/shop"
                className="focus-ring group inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-ink"
              >
                <span className="border-b border-ink/25 pb-0.5 transition-colors group-hover:border-brand">
                  Shop all cases
                </span>
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ScrollEffects />
    </>
  );
}
