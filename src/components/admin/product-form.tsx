"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { PRODUCT_CATEGORIES, PHONE_MODELS } from "@/lib/catalog/catalog-config";
import type { Product, ProductColor } from "@/lib/catalog/types";

const CASE_PATTERNS = [
  "terrazzo",
  "marble",
  "gradient",
  "botanical",
  "waves",
  "arcs",
  "grid",
  "checker",
  "ink",
  "sunset",
  "linen",
  "orbit",
] as const;

const schema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and hyphens only."),
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(2000),
  details: z.string().trim().min(10).max(4000),
  category: z.enum(["minimal", "art", "nature", "texture", "clear"]),
  pattern: z.enum(CASE_PATTERNS),
  price: z.coerce.number().int().min(0),
  compareAtPrice: z.coerce.number().int().min(0).optional().or(z.literal("")),
  phoneModels: z.array(z.string()).min(1, "Select at least one device."),
  status: z.enum(["draft", "active", "archived"]),
  imageUrl: z.string().trim().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

interface ProductFormProps {
  mode: "create" | "edit";
  initial?: Product | null;
}

export function ProductForm({ mode, initial }: ProductFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string>(initial?.imageUrl ?? "");
  const [printifyProductId, setPrintifyProductId] = useState<string>(
    initial?.printify?.productId ?? "",
  );
  const [printifyVariantId, setPrintifyVariantId] = useState<string>(
    initial?.printify?.variantId ?? "",
  );
  const [printifyGlossyVariantId, setPrintifyGlossyVariantId] = useState<string>(
    initial?.printify?.finishVariantIds?.glossy ?? "",
  );
  const [printifyMatteVariantId, setPrintifyMatteVariantId] = useState<string>(
    initial?.printify?.finishVariantIds?.matte ?? "",
  );
  const [uploading, setUploading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: {
      slug: initial?.slug ?? "",
      name: initial?.name ?? "",
      tagline: initial?.tagline ?? "",
      description: initial?.description ?? "",
      details: initial?.details ?? "",
      category: initial?.category ?? "minimal",
      pattern: (initial?.pattern as FormValues["pattern"]) ?? "terrazzo",
      price: initial?.price ?? 0,
      compareAtPrice:
        initial?.compareAtPrice != null ? initial.compareAtPrice : "",
      phoneModels: initial?.phoneModels ?? [],
      status: initial?.status ?? "draft",
      imageUrl: initial?.imageUrl ?? "",
    },
  });

  useEffect(() => {
    form.setValue("imageUrl", imageUrl);
  }, [imageUrl, form]);

  const selectedPhoneModels =
    useWatch({ control: form.control, name: "phoneModels" }) ?? [];

  async function uploadFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const payload = (await res.json().catch(() => null)) as
        | { url?: string; error?: string }
        | null;
      if (!res.ok || !payload?.url) {
        throw new Error(payload?.error ?? "Upload failed.");
      }
      setImageUrl(payload.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const body = {
        slug: values.slug,
        name: values.name,
        tagline: values.tagline,
        description: values.description,
        details: values.details,
        category: values.category,
        pattern: values.pattern,
        price: values.price,
        compareAtPrice:
          values.compareAtPrice === "" ? null : Number(values.compareAtPrice),
        phoneModels: values.phoneModels,
        status: values.status,
        imageUrl: imageUrl || null,
        printify: {
          productId: printifyProductId || null,
          variantId: printifyVariantId || null,
          finishVariantIds: {
            glossy: printifyGlossyVariantId || null,
            matte: printifyMatteVariantId || null,
          },
        },
        colors: buildColors(),
      };

      const url =
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${initial?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await res.json().catch(() => null)) as
        | { error?: string; id?: string }
        | null;
      if (!res.ok) {
        throw new Error(payload?.error ?? "Save failed.");
      }
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const input =
    "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted-foreground focus-ring";
  const label = "mb-1.5 block text-[0.8125rem] font-medium text-ink";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>Slug</label>
          <input className={input} {...form.register("slug")} />
          {form.formState.errors.slug ? (
            <p className="mt-1 text-xs text-destructive">
              {form.formState.errors.slug.message}
            </p>
          ) : null}
        </div>
        <div>
          <label className={label}>Name</label>
          <input className={input} {...form.register("name")} />
          {form.formState.errors.name ? (
            <p className="mt-1 text-xs text-destructive">
              {form.formState.errors.name.message}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label className={label}>Tagline</label>
        <input className={input} {...form.register("tagline")} />
      </div>

      <div>
        <label className={label}>Description</label>
        <textarea
          rows={4}
          className={cn(input, "h-auto py-2.5")}
          {...form.register("description")}
        />
      </div>

      <div>
        <label className={label}>Details</label>
        <textarea
          rows={4}
          className={cn(input, "h-auto py-2.5")}
          {...form.register("details")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={label}>Category</label>
          <select className={input} {...form.register("category")}>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Pattern</label>
          <select className={input} {...form.register("pattern")}>
            {CASE_PATTERNS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Status</label>
          <select className={input} {...form.register("status")}>
            <option value="draft">Draft (hidden)</option>
            <option value="active">Active (live)</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>Price (cents)</label>
          <input type="number" className={input} {...form.register("price")} />
        </div>
        <div>
          <label className={label}>Compare-at price (cents, optional)</label>
          <input
            type="number"
            className={input}
            {...form.register("compareAtPrice")}
          />
        </div>
      </div>

      <div>
        <label className={label}>Devices</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PHONE_MODELS.map((model) => {
            const checked = selectedPhoneModels.includes(model.id);
            return (
              <label
                key={model.id}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm transition-colors",
                  checked ? "border-ink bg-secondary" : "bg-white hover:bg-paper",
                )}
              >
                <input
                  type="checkbox"
                  className="size-4"
                  checked={checked}
                  onChange={(e) => {
                    const current = form.getValues("phoneModels") ?? [];
                    if (e.target.checked) {
                      form.setValue("phoneModels", [...current, model.id], {
                        shouldValidate: true,
                      });
                    } else {
                      form.setValue(
                        "phoneModels",
                        (current ?? []).filter((v) => v !== model.id),
                        { shouldValidate: true },
                      );
                    }
                  }}
                />
                {model.name}
              </label>
            );
          })}
        </div>
        {form.formState.errors.phoneModels ? (
          <p className="mt-1 text-xs text-destructive">
            {form.formState.errors.phoneModels.message}
          </p>
        ) : null}
      </div>

      <div>
        <label className={label}>Product image (Vercel Blob)</label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt="Product"
              className="h-24 w-24 rounded-xl border border-line object-cover"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-xl border border-dashed border-line bg-secondary text-muted-foreground">
              <ImagePlus className="size-6" />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <label className="focus-ring inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary">
              {uploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {uploading ? "Uploading…" : "Upload image"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadFile(file);
                  e.target.value = "";
                }}
              />
            </label>
            {imageUrl ? (
              <button
                type="button"
                onClick={() => setImageUrl("")}
                className="focus-ring inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-secondary"
              >
                <Trash2 className="size-4" />
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div>
        <label className={label}>Printify product ID</label>
        <input
          className={input}
          value={printifyProductId}
          onChange={(e) => setPrintifyProductId(e.target.value)}
          placeholder="e.g. 5d39b15b..."
        />
      </div>

      <div>
        <label className={label}>Printify variant ID</label>
        <input
          className={input}
          value={printifyVariantId}
          onChange={(e) => setPrintifyVariantId(e.target.value)}
          placeholder="e.g. 12345"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Click a variant in the Printify catalog browser to copy both IDs.
        </p>
      </div>

      <div>
        <label className={label}>Printify Glossy variant ID</label>
        <input
          className={input}
          value={printifyGlossyVariantId}
          onChange={(e) => setPrintifyGlossyVariantId(e.target.value)}
          placeholder="e.g. 12345"
        />
      </div>

      <div>
        <label className={label}>Printify Matte variant ID</label>
        <input
          className={input}
          value={printifyMatteVariantId}
          onChange={(e) => setPrintifyMatteVariantId(e.target.value)}
          placeholder="e.g. 12345"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Leave a finish blank to use the default Printify variant ID.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : null}
          {mode === "create" ? "Create product" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="focus-ring inline-flex h-11 items-center justify-center rounded-full border border-line bg-white px-6 text-sm font-medium text-ink transition-colors hover:bg-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function buildColors(): ProductColor[] {
  return [
    {
      slug: "default",
      name: "Default",
      hex: "#F1EADF",
      accentHex: "#B4694A",
    },
  ];
}
