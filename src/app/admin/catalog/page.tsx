import { getProducts, getPriceBounds } from "@/lib/catalog/repository";
import { formatPrice } from "@/lib/format";

export const metadata = {
  title: "Admin catalog | Foldren",
  robots: { index: false, follow: false },
};

export default async function AdminCatalogPage() {
  const [result, bounds] = await Promise.all([
    getProducts({ perPage: 48, sort: "featured" }),
    getPriceBounds(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Catalog</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Products
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Read-only view of the active catalog served by{" "}
          <code className="font-mono text-xs text-ink">src/lib/catalog/repository.ts</code>.
          The storefront currently reads the demo catalog; moving products to
          MongoDB behind the same repository seam will enable create, edit and
          archive actions here without UI rewrites.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Products
          </p>
          <p className="mt-2 text-xl font-medium text-ink">{result.total}</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Price range
          </p>
          <p className="mt-2 text-xl font-medium text-ink">
            {formatPrice(bounds.min)}–{formatPrice(bounds.max)}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Data source
          </p>
          <p className="mt-2 text-sm font-medium text-ink">Demo repository</p>
          <p className="mt-1 text-xs text-muted-foreground">DB-backed catalog pending</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.5rem] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs tracking-[0.08em] text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Colors</th>
                <th className="px-4 py-3 font-medium">Models</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.items.map((product) => (
                <tr key={product.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{product.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      /products/{product.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground capitalize">
                    {product.category}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink">
                    {formatPrice(product.price)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {product.colors.length}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {product.phoneModels.length}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-ink">
                      {product.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        To enable editing: persist products in MongoDB, update the repository to
        read/write them, and add authenticated admin mutations. This keeps the
        storefront UI unchanged because it already consumes the repository.
      </p>
    </div>
  );
}
