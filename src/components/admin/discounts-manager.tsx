"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";

import type { DiscountRecord } from "@/lib/discounts/repository";

const schema = z.object({
  code: z.string().trim().min(2).max(40),
  type: z.enum(["percent", "fixed"]),
  value: z.coerce.number().int().min(0),
  minOrderCents: z.coerce.number().int().min(0).default(0),
  maxUses: z.coerce.number().int().min(1).optional().or(z.literal("")),
  expiresAt: z.string().optional().or(z.literal("")),
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export function DiscountsManager({
  initial,
}: {
  initial: DiscountRecord[];
}) {
  const router = useRouter();
  const [discounts, setDiscounts] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: {
      code: "",
      type: "percent",
      value: 10,
      minOrderCents: 0,
      maxUses: "",
      expiresAt: "",
      description: "",
    },
  });

  async function refresh() {
    const res = await fetch("/api/admin/discounts");
    const payload = await res.json().catch(() => null);
    if (payload?.discounts) setDiscounts(payload.discounts);
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: values.code,
          type: values.type,
          value: values.value,
          minOrderCents: values.minOrderCents,
          maxUses: values.maxUses === "" ? null : Number(values.maxUses),
          expiresAt: values.expiresAt === "" ? null : values.expiresAt,
          description: values.description === "" ? null : values.description,
          active: true,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "Create failed.");
      setShowForm(false);
      form.reset();
      await refresh();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function toggle(id: string) {
    const current = discounts.find((d) => d.id === id);
    if (!current) return;
    await fetch(`/api/admin/discounts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !current.active }),
    });
    await refresh();
  }

  async function remove(id: string, code: string) {
    if (!confirm(`Delete discount ${code}?`)) return;
    await fetch(`/api/admin/discounts/${id}`, { method: "DELETE" });
    await refresh();
    router.refresh();
  }

  const input =
    "h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink placeholder:text-muted-foreground focus-ring";

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="focus-ring inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="size-4" />
          {showForm ? "Cancel" : "New discount"}
        </button>
      </div>

      {showForm ? (
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4 rounded-[1.5rem] border border-line bg-white p-5 sm:p-6"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
                Code
              </label>
              <input className={input} {...form.register("code")} />
            </div>
            <div>
              <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
                Type
              </label>
              <select className={input} {...form.register("type")}>
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (cents)</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
                Value
              </label>
              <input type="number" className={input} {...form.register("value")} />
            </div>
            <div>
              <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
                Min order (cents)
              </label>
              <input
                type="number"
                className={input}
                {...form.register("minOrderCents")}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
                Max uses (optional)
              </label>
              <input
                type="number"
                className={input}
                {...form.register("maxUses")}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
                Expires at (ISO, optional)
              </label>
              <input
                type="text"
                placeholder="2026-12-31T23:59:59Z"
                className={input}
                {...form.register("expiresAt")}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[0.8125rem] font-medium text-ink">
                Description
              </label>
              <input className={input} {...form.register("description")} />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {submitting ? "Creating…" : "Create discount"}
          </button>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-[1.5rem] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs tracking-[0.08em] text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Value</th>
                <th className="px-4 py-3 font-medium">Uses</th>
                <th className="px-4 py-3 font-medium">Min order</th>
                <th className="px-4 py-3 font-medium">Expires</th>
                <th className="px-4 py-3 font-medium">Active</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {discounts.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    No discount codes yet.
                  </td>
                </tr>
              ) : (
                discounts.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-medium text-ink">{d.code}</td>
                    <td className="px-4 py-3 text-muted-foreground">{d.type}</td>
                    <td className="px-4 py-3 tabular-nums text-ink">
                      {d.type === "percent" ? `${d.value}%` : `${d.value}¢`}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {d.uses}
                      {d.maxUses ? ` / ${d.maxUses}` : ""}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {d.minOrderCents ? `${d.minOrderCents}¢` : "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {d.expiresAt
                        ? new Date(d.expiresAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggle(d.id)}
                        className="focus-ring"
                        aria-label={d.active ? "Deactivate" : "Activate"}
                      >
                        {d.active ? (
                          <ToggleRight className="size-6 text-ink" />
                        ) : (
                          <ToggleLeft className="size-6 text-muted-foreground" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => remove(d.id, d.code)}
                        className="focus-ring inline-flex h-8 items-center gap-1 rounded-full border border-line bg-white px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/5"
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </button>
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
