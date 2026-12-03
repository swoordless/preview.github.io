import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductForm } from "@/components/admin/product-form";

export const metadata = {
  title: "New product | Foldren admin",
  robots: { index: false, follow: false },
};

export default function NewProductPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/products"
        className="focus-ring inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" />
        Back to products
      </Link>
      <div>
        <p className="text-eyebrow text-muted-foreground">New product</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Create a case
        </h1>
      </div>
      <ProductForm mode="create" />
    </div>
  );
}
