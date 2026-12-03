import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getSessionUser } from "@/lib/auth/session";
import { needsEmailVerification } from "@/lib/auth/verification-access";
import { ProductDetail } from "@/components/storefront/product-detail";
import { ProductRail } from "@/components/storefront/product-rail";
import { ReviewSection } from "@/components/storefront/review-section";
import { SectionHeading } from "@/components/storefront/section-heading";
import {
  getAllProductSlugs,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/catalog/repository";
import { siteConfig } from "@/lib/config/site";
import {
  listReviews,
  reviewEligibility,
  reviewSummary,
} from "@/lib/reviews/repository";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Case not found" };
  }

  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${product.name} — ${siteConfig.name}`,
      description: product.tagline,
      url: `/products/${product.slug}`,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const [related, reviews, summary, user] = await Promise.all([
    getRelatedProducts(product, 4),
    listReviews(product.id),
    reviewSummary(product.id),
    getSessionUser(),
  ]);

  const baseEligibility = user
    ? await reviewEligibility(user.id, product.id)
    : { canReview: false, hasReviewed: false };
  // Keep the form consistent with the API's verification gate; the API still
  // rechecks this before writing anything.
  const eligibility = {
    ...baseEligibility,
    canReview:
      user && !needsEmailVerification(user) ? baseEligibility.canReview : false,
  };

  // Structured data is deliberately limited to facts we can stand behind.
  // Aggregate ratings are omitted until real, verified reviews exist.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    brand: { "@type": "Brand", name: siteConfig.name },
    category: product.category,
    offers: {
      "@type": "Offer",
      priceCurrency: siteConfig.currency,
      price: (product.price / 100).toFixed(2),
      availability: "https://schema.org/InStock",
      url: `${siteConfig.url.replace(/\/$/, "")}/products/${product.slug}`,
      seller: { "@type": "Organization", name: siteConfig.legalName },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <ProductDetail product={product} />

      <ReviewSection
        productId={product.id}
        productName={product.name}
        reviews={reviews}
        summary={summary}
        canReview={eligibility.canReview}
        hasReviewed={eligibility.hasReviewed}
      />

      {related.length > 0 ? (
        <section className="border-t border-line bg-paper py-16 sm:py-20">
          <div className="container-page">
            <SectionHeading
              eyebrow="You might also like"
              title="More from the collection"
              action={{ label: "Shop all cases", href: "/shop" }}
            />
            <ProductRail
              products={related}
              label="Related cases"
              className="mt-10"
            />
          </div>
        </section>
      ) : null}
    </>
  );
}
