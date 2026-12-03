import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ContentPage } from "@/components/storefront/content-page";

export const metadata: Metadata = {
  title: "Payment cancelled",
  description: "Your Foldren payment was cancelled before it went through.",
  robots: { index: false, follow: false },
};

export default function CancelPage() {
  return (
    <ContentPage
      eyebrow="Payment"
      title="Payment cancelled."
      description="No charge was made. Nothing is being prepared for print, and your cart is still saved if you decide to go ahead."
    >
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/shop"
          className="focus-ring inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Back to the collection
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/checkout"
          className="focus-ring inline-flex h-12 items-center gap-2 rounded-full border border-line px-7 text-sm font-medium text-ink transition-colors hover:bg-secondary"
        >
          Return to checkout
        </Link>
      </div>
    </ContentPage>
  );
}
