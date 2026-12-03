"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

interface PrintifyProduct {
  id: string;
  title: string;
  variants: Array<{ id: number; title: string; is_enabled: boolean }>;
}

export function PrintifyCatalogBrowser() {
  const [products, setProducts] = useState<PrintifyProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/printify?page=${page}`)
      .then((r) => r.json())
      .then((p) => {
        if (cancelled) return;
        if (p.error) throw new Error(p.error);
        setProducts(p.data ?? []);
        setLastPage(p.last_page ?? 1);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  function copy(text: string) {
    navigator.clipboard?.writeText(text);
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="focus-ring inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary disabled:opacity-50"
        >
          Prev
        </button>
        <span className="text-sm text-muted-foreground">
          Page {page} of {lastPage}
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
          disabled={page >= lastPage}
          className="focus-ring inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary disabled:opacity-50"
        >
          Next
        </button>
        {loading ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : null}
      </div>

      <div className="overflow-hidden rounded-[1.5rem] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs tracking-[0.08em] text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Product ID</th>
                <th className="px-4 py-3 font-medium">Variants</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-ink">{p.title}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {p.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.variants
                          .filter((v) => v.is_enabled)
                          .map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => copy(`${p.id}|${v.id}`)}
                              className="focus-ring inline-flex items-center gap-1 rounded-full border border-line bg-secondary px-2.5 py-1 text-[0.6875rem] font-medium text-ink transition-colors hover:bg-secondary/80"
                              title={`Copy "${p.id}|${v.id}"`}
                            >
                              {v.title}
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Publishing maps variants automatically. If you need to repair a legacy
        mapping, click a variant to copy <code className="font-mono">productId|variantId</code>
        and paste the product ID into a Foldren product&apos;s &quot;Printify product
        ID&quot; field. Use &quot;Printify Glossy variant ID&quot; and &quot;Printify Matte
        variant ID&quot; when the provider has separate finishes, or
        &quot;Printify variant ID&quot; as the fallback for both. Orders are sent to
        Printify after a successful payment.
      </p>
    </div>
  );
}
