"use client";

import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

interface PublishRow {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "active" | "archived";
  imageUrl?: string | null;
  printify?: {
    productId?: string | null;
    publishingStatus?: "draft" | "publishing" | "published" | "failed" | null;
    external?: { id?: string | null; handle?: string | null } | null;
    publishError?: string | null;
    publishedAt?: string | null;
  } | null;
}

const BADGE_STYLES: Record<string, string> = {
  published: "border-emerald-200 bg-emerald-50 text-emerald-800",
  publishing: "border-amber-200 bg-amber-50 text-amber-800",
  failed: "border-destructive/20 bg-destructive/5 text-destructive",
  draft: "border-line bg-secondary text-muted-foreground",
};

export function PrintifyPublishList({ products }: { products: PublishRow[] }) {
  const [rows, setRows] = useState(products);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function publish(productId: string) {
    setBusyId(productId);
    setErrors((current) => ({ ...current, [productId]: "" }));

    try {
      const response = await fetch("/api/admin/printify/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const payload = await response.json();

      if (payload.product) {
        setRows((current) =>
          current.map((row) => (row.id === productId ? payload.product : row)),
        );
      }

      if (!response.ok) {
        setErrors((current) => ({
          ...current,
          [productId]: payload.error ?? "Publishing failed. Try again.",
        }));
      }
    } catch {
      setErrors((current) => ({
        ...current,
        [productId]: "Publishing failed. Check your connection and try again.",
      }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
          Publishing queue
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Publish a Foldren product to Printify. Products stay hidden from the
          storefront while they are publishing or after a failure, and can be
          retried safely.
        </p>
      </div>

      <div className="overflow-hidden rounded-[1.5rem] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs tracking-[0.08em] text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Publish state</th>
                <th className="px-4 py-3 font-medium">Printify ID</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    No Foldren products yet. Create one first.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const state = row.printify?.publishingStatus ?? "draft";
                  const error = errors[row.id] ?? row.printify?.publishError;
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{row.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {row.slug}
                        </p>
                        {error ? (
                          <p className="mt-2 max-w-md text-xs leading-relaxed text-destructive">
                            {error}
                          </p>
                        ) : null}
                        {row.printify?.external?.handle ? (
                          <p className="mt-1 max-w-md truncate text-xs text-muted-foreground">
                            {row.printify.external.handle}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium capitalize ${
                            BADGE_STYLES[state] ?? BADGE_STYLES.draft
                          }`}
                        >
                          {state}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {row.printify?.productId ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => publish(row.id)}
                          disabled={busyId === row.id || !row.imageUrl}
                          title={
                            row.imageUrl
                              ? undefined
                              : "Add a product image before publishing."
                          }
                          className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-medium text-ink transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {busyId === row.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="size-3.5" />
                          )}
                          {state === "published" ? "Republish" : "Publish"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
