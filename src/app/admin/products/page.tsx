import Link from "next/link";
import { Plus } from "lucide-react";

import { StatusToggle } from "@/components/admin/status-toggle";
import { DeleteButton } from "@/components/admin/delete-button";
import { getAllProducts } from "@/lib/catalog/repository";
import { formatPrice } from "@/lib/format";

export const metadata = {
  title: "Admin products | Foldren",
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage() {
  const products = await getAllProducts();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-eyebrow text-muted-foreground">Catalog</p>
          <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
            Products
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {products.length} product{products.length === 1 ? "" : "s"} in the
            database. Create, edit, hide or delete. Changes are live on the
            storefront immediately.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="focus-ring inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="size-4" />
          New product
        </Link>
      </div>

      <div className="overflow-hidden rounded-[1.5rem] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs tracking-[0.08em] text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Image</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    No products yet. Create your first one.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="align-middle">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{product.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {product.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground capitalize">
                      {product.category}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-4 py-3">
                      {product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.imageUrl}
                          alt=""
                          className="h-10 w-10 rounded-lg border border-line object-cover"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusToggle id={product.id} status={product.status} />
                      {product.printify?.publishingStatus ? (
                        <p className="mt-1 text-xs capitalize text-muted-foreground">
                          Printify: {product.printify.publishingStatus}
                          {product.printify.publishError
                            ? ` — ${product.printify.publishError}`
                            : ""}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="focus-ring inline-flex h-8 items-center rounded-full border border-line bg-white px-3 text-xs font-medium text-ink transition-colors hover:bg-secondary"
                        >
                          Edit
                        </Link>
                        <DeleteButton id={product.id} name={product.name} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
