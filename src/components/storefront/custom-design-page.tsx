"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { CustomDesignThumbnail } from "@/components/storefront/custom-design-thumbnail";
import { Price } from "@/components/storefront/price";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  groupPhoneModelsByBrand,
} from "@/lib/catalog/catalog-config";
import {
  getProductFinishName,
  isProductFinishSlug,
  PRODUCT_FINISHES,
} from "@/lib/catalog/finishes";
import type {
  CasePattern,
  ProductCategorySlug,
  ProductFinishSlug,
} from "@/lib/catalog/types";
import {
  getCustomDesignStyle,
  type CustomDesignStyleId,
} from "@/lib/custom-design/styles";
import { isCustomDesignRef, type CustomDesignRef } from "@/lib/custom-design/types";
import {
  CUSTOM_DESIGN_ACCEPT,
  isCustomDesignPathname,
  normalizeCustomDesignFile,
  safeCustomDesignFilename,
} from "@/lib/custom-design/validation";
import { cn } from "@/lib/utils";

const TYPE_ERROR = "Choose a PNG, JPG, JPEG, SVG or PDF under 10MB.";
const SAVE_ERROR = "Your design could not be saved. Please try again.";

export interface CustomDesignColorOption {
  slug: string;
  name: string;
  hex: string;
  accentHex: string;
  pattern?: CasePattern;
}

export interface CustomDesignProductOption {
  id: string;
  slug: string;
  name: string;
  price: number;
  pattern: CasePattern;
  category: ProductCategorySlug;
  colors: CustomDesignColorOption[];
}

interface CustomDesignPageProps {
  products: CustomDesignProductOption[];
  initialProductSlug: string;
  initialPhoneModelId: string;
  initialFinishSlug: ProductFinishSlug;
  initialColorSlug: string;
  initialStyleId?: CustomDesignStyleId;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** XHR is used here only because `fetch` cannot report upload progress. */
function putDesign(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", uploadUrl, true);
    request.setRequestHeader("Content-Type", contentType);

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };
    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error("upload failed"));
        return;
      }
      onProgress(100);
      resolve();
    };
    request.onerror = () => reject(new Error("upload failed"));
    request.onabort = () => reject(new Error("upload aborted"));
    request.send(file);
  });
}

export function CustomDesignPage({
  products,
  initialProductSlug,
  initialPhoneModelId,
  initialFinishSlug,
  initialColorSlug,
  initialStyleId,
}: CustomDesignPageProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadIdRef = useRef(0);

  const [phoneModelId, setPhoneModelId] = useState(initialPhoneModelId);
  const [finishSlug, setFinishSlug] =
    useState<ProductFinishSlug>(initialFinishSlug);

  const [design, setDesign] = useState<CustomDesignRef>();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const product =
    products.find((entry) => entry.slug === initialProductSlug) ?? products[0];
  const selectedStyle = getCustomDesignStyle(initialStyleId);
  const selectedColor =
    product?.colors.find((entry) => entry.slug === initialColorSlug) ??
    product?.colors[0];

  const modelGroups = groupPhoneModelsByBrand();
  const selectedModel = modelGroups
    .flatMap((group) => group.models)
    .find((model) => model.id === phoneModelId);
  const variantReady = Boolean(
    product && selectedColor && selectedModel && isProductFinishSlug(finishSlug),
  );

  const upload = useCallback(async (file: File) => {
    const declared = normalizeCustomDesignFile(file);
    const uploadId = ++uploadIdRef.current;

    setDesign(undefined);
    setError(null);
    setProgress(0);

    if (!declared) {
      setError(TYPE_ERROR);
      return;
    }

    setUploading(true);

    const fail = () => {
      if (uploadId === uploadIdRef.current) setError(SAVE_ERROR);
    };

    try {
      const preparedResponse = await fetch("/api/custom-design/upload-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
        body: JSON.stringify({
          name: file.name,
          type: declared.contentType,
          size: file.size,
        }),
      });
      if (!preparedResponse.ok) {
        fail();
        return;
      }
      if (uploadId !== uploadIdRef.current) return;

      const prepared = (await preparedResponse.json()) as {
        uploadUrl?: unknown;
        pathname?: unknown;
      };
      if (uploadId !== uploadIdRef.current) return;
      if (
        typeof prepared.uploadUrl !== "string" ||
        typeof prepared.pathname !== "string" ||
        !isCustomDesignPathname(prepared.pathname) ||
        !prepared.pathname.endsWith(`.${declared.extension}`)
      ) {
        fail();
        return;
      }

      await putDesign(prepared.uploadUrl, file, declared.contentType, (percent) => {
        if (uploadId === uploadIdRef.current) setProgress(percent);
      });
      if (uploadId !== uploadIdRef.current) return;

      const finalizeResponse = await fetch("/api/custom-design/finalize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
        body: JSON.stringify({
          pathname: prepared.pathname,
          contentType: declared.contentType,
          filename: file.name,
        }),
      });
      if (!finalizeResponse.ok) {
        fail();
        return;
      }
      if (uploadId !== uploadIdRef.current) return;

      const finalized = (await finalizeResponse.json()) as { design?: unknown };
      if (uploadId !== uploadIdRef.current) return;
      if (!isCustomDesignRef(finalized.design)) {
        fail();
        return;
      }

      setDesign(finalized.design);
      setProgress(100);
    } catch {
      if (uploadId === uploadIdRef.current) setError(SAVE_ERROR);
    } finally {
      if (uploadId === uploadIdRef.current) setUploading(false);
    }
  }, []);

  function removeDesign() {
    uploadIdRef.current += 1;
    setDesign(undefined);
    setUploading(false);
    setProgress(0);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function continueToCheckout() {
    if (!design || !variantReady || !product || !selectedColor || !selectedModel) return;

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        pattern: selectedColor.pattern ?? product.pattern,
        base: selectedColor.hex,
        accent: selectedColor.accentHex,
        transparent: product.category === "clear",
        colorSlug: selectedColor.slug,
        colorName: selectedColor.name,
        finishSlug,
        finishName: getProductFinishName(finishSlug),
        phoneModelId: selectedModel.id,
        phoneModelName: selectedModel.name,
        unitPrice: product.price,
        design,
      },
      1,
    );
    router.push("/checkout");
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              href="/"
              className="focus-ring inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-ink"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            Custom design
          </li>
        </ol>
      </nav>

      <header className="mt-6 max-w-2xl border-b border-line pb-8">
        <p className="text-eyebrow text-muted-foreground">Made yours</p>
        {selectedStyle ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Starting with {selectedStyle.title}
          </p>
        ) : null}
        <h1 className="mt-3 text-[clamp(2.25rem,6vw,3.5rem)] leading-[0.98] font-medium tracking-[-0.045em] text-ink">
          Create your own design
        </h1>
        <p className="mt-3 max-w-xl text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
          Your artwork is stored privately and prepared by our studio. It is never
          sent to a stock print provider.
        </p>
      </header>

      <div className="mt-8 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.86fr)] lg:gap-8">
        <section className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-7">
          <p className="text-eyebrow text-muted-foreground">Step 01</p>
          <h2 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-ink">
            Upload your design
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Upload your artwork to personalize your phone case.
          </p>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const dropped = event.dataTransfer.files?.[0];
              if (dropped) void upload(dropped);
            }}
            className={cn(
              "mt-6 flex min-w-0 flex-col items-center rounded-2xl border border-dashed px-5 py-9 text-center transition-colors sm:px-8",
              dragging ? "border-primary bg-secondary" : "border-line bg-white",
            )}
          >
            <input
              ref={fileInputRef}
              id="custom-design-file"
              type="file"
              accept={CUSTOM_DESIGN_ACCEPT}
              className="sr-only"
              onChange={(event) => {
                const picked = event.target.files?.[0];
                event.target.value = "";
                if (picked) void upload(picked);
              }}
            />
            <span className="flex size-12 items-center justify-center rounded-full border border-line bg-secondary text-ink">
              <UploadCloud className="size-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-medium text-ink">
              Drag and drop your file here
            </p>
            <label
              htmlFor="custom-design-file"
              className="focus-ring mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white px-6 text-sm font-medium text-ink transition-colors hover:bg-secondary"
            >
              Choose file
            </label>
            <p className="mt-4 max-w-full text-xs text-muted-foreground">
              PNG, JPG, JPEG, SVG or PDF · up to 10MB
            </p>
          </div>

          {error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {uploading ? (
            <div className="mt-5" aria-live="polite">
              <div
                role="progressbar"
                aria-label="Upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
              >
                <div
                  className="h-full bg-primary transition-[width] duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Uploading design · {progress}%
              </p>
            </div>
          ) : null}

          {design ? (
            <div className="mt-6 flex min-w-0 flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center">
              <div className="aspect-square w-full max-w-[11rem] shrink-0 overflow-hidden rounded-xl border border-line bg-white p-2">
                <CustomDesignThumbnail
                  design={design}
                  className="size-full rounded-lg bg-secondary"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-eyebrow text-muted-foreground">Your artwork</p>
                <p className="mt-1 truncate text-sm font-medium text-ink">
                  {safeCustomDesignFilename(design.filename)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatFileSize(design.size)}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="focus-ring inline-flex min-h-10 items-center justify-center rounded-full border border-line bg-white px-5 text-xs font-medium text-ink transition-colors hover:bg-secondary"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={removeDesign}
                    className="focus-ring inline-flex min-h-10 items-center justify-center rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-ink"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <aside className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-7">
          <p className="text-eyebrow text-muted-foreground">Step 02</p>
          <h2 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-ink">
            Your case
          </h2>

          {product ? (
            <div className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="custom-device"
                  className="text-eyebrow text-muted-foreground"
                >
                  Device
                </label>
                <Select
                  value={phoneModelId || null}
                  onValueChange={(value) => setPhoneModelId(value ?? "")}
                >
                  <SelectTrigger
                    id="custom-device"
                    size="lg"
                    className="mt-2 w-full justify-between rounded-xl border-line bg-white px-4 text-sm"
                  >
                    <SelectValue placeholder="Select your phone model" />
                  </SelectTrigger>
                  <SelectContent align="start" alignItemWithTrigger={false}>
                    {modelGroups.map((group) => (
                      <SelectGroup key={group.brand}>
                        <SelectLabel>{group.brand}</SelectLabel>
                        {group.models.map((model) => (
                          <SelectItem key={model.id} value={model.id}>
                            {model.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <fieldset>
                <legend className="text-eyebrow text-muted-foreground">Finish</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PRODUCT_FINISHES.map((finish) => (
                    <label
                      key={finish.slug}
                      className={cn(
                        "flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm transition-colors",
                        finish.slug === finishSlug
                          ? "border-primary bg-secondary text-ink"
                          : "border-line bg-white text-muted-foreground hover:bg-secondary",
                      )}
                    >
                      <input
                        type="radio"
                        name="custom-finish"
                        value={finish.slug}
                        checked={finish.slug === finishSlug}
                        onChange={() => setFinishSlug(finish.slug)}
                        className="focus-ring size-4 shrink-0 accent-primary"
                      />
                      {finish.name}
                    </label>
                  ))}
                </div>
              </fieldset>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-5 text-xs">
                {selectedStyle ? (
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">Starting point</dt>
                    <dd className="mt-1 truncate font-medium text-ink">
                      {selectedStyle.title}
                    </dd>
                  </div>
                ) : null}
                <div className="min-w-0">
                  <dt className="text-muted-foreground">Case</dt>
                  <dd className="mt-1 truncate font-medium text-ink">{product.name}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-muted-foreground">Colour</dt>
                  <dd className="mt-1 truncate font-medium text-ink">
                    {selectedColor?.name ?? "—"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-muted-foreground">Device</dt>
                  <dd className="mt-1 truncate font-medium text-ink">
                    {selectedModel?.name ?? "Not selected"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-muted-foreground">Finish</dt>
                  <dd className="mt-1 font-medium text-ink">
                    {getProductFinishName(finishSlug)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-baseline gap-2 border-t border-line pt-5">
                <Price amount={product.price} size="lg" />
                <span className="text-xs text-muted-foreground">USD</span>
              </div>

              <button
                type="button"
                onClick={continueToCheckout}
                disabled={!design || !variantReady}
                className="focus-ring inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Continue to checkout
              </button>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Custom artwork is made by hand after your order. Tracking is
                included on every shipment.
              </p>
            </div>
          ) : (
            <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
              There are no cases available right now. Browse the{" "}
              <Link href="/shop" className="underline underline-offset-4 hover:text-ink">
                shop
              </Link>{" "}
              for updates.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
