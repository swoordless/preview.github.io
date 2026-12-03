import { PrintifyCatalogBrowser } from "@/components/admin/printify-catalog-browser";
import { PrintifyPublishList } from "@/components/admin/printify-publish-list";
import { getAllProducts } from "@/lib/catalog/repository";
import { isPrintifyConfigured } from "@/lib/printify/config";

export const metadata = {
  title: "Admin Printify | Foldren",
  robots: { index: false, follow: false },
};

export default async function AdminPrintifyPage() {
  const configured = isPrintifyConfigured();
  const products = await getAllProducts();
  const publishRows = products.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    status: product.status,
    imageUrl: product.imageUrl,
    printify: product.printify
      ? {
          productId: product.printify.productId,
          publishingStatus: product.printify.publishingStatus,
          external: product.printify.external,
          publishError: product.printify.publishError,
          publishedAt: product.printify.publishedAt,
        }
      : null,
  }));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Printify</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Printify catalog
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Publish Foldren products to Printify and browse the resulting shop
          products. Orders are sent to Printify after a successful Stripe or
          PayPal payment. Custom artwork orders stay manual.
        </p>
      </div>

      {!configured ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Printify is not configured. Add PRINTIFY_API_TOKEN and
          PRINTIFY_SHOP_ID to the server environment to enable publishing.
        </div>
      ) : null}

      <PrintifyPublishList products={publishRows} />
      <PrintifyCatalogBrowser />
    </div>
  );
}
