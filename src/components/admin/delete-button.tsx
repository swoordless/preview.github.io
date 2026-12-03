"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function remove() {
    if (!confirm(`Delete “${name}”? This cannot be undone.`)) return;
    setPending(true);
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        alert(payload?.error ?? "Delete failed.");
        return;
      }
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={pending}
      className="focus-ring inline-flex h-8 items-center gap-1 rounded-full border border-line bg-white px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/5 disabled:opacity-60"
    >
      <Trash2 className="size-3.5" />
      {pending ? "…" : "Delete"}
    </button>
  );
}
