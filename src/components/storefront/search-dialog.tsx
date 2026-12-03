"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { track } from "@/lib/analytics/track";
import { PHONE_MODELS } from "@/lib/catalog/catalog-config";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "Terrazzo",
  "Marble",
  "Minimal",
  "Botanical",
  "iPhone 16 Pro",
];

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  // Reset the field when the dialog closes, without an effect that would
  // trigger a second render on every open/close cycle.
  function handleOpenChange(next: boolean) {
    if (!next) setQuery("");
    onOpenChange(next);
  }

  function go(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    track({ name: "search", queryLength: trimmed.length, surface: "dialog" });
    handleOpenChange(false);
    router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[14%] max-w-[min(38rem,calc(100%-2rem))] translate-y-0 gap-0 overflow-hidden rounded-2xl p-0"
      >
        <DialogTitle className="sr-only">Search cases</DialogTitle>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            go(query);
          }}
          className="flex items-center gap-3 border-b border-line px-4"
        >
          <Search className="size-4 shrink-0 text-stone" strokeWidth={1.6} />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search designs, colours or phone models"
            aria-label="Search products"
            className="h-14 rounded-none border-0 bg-transparent px-0 text-[0.9375rem] shadow-none focus-visible:ring-0"
          />
          <button
            type="submit"
            className="focus-ring flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
            disabled={!query.trim()}
            aria-label="Search"
          >
            <ArrowRight className="size-3.5" />
          </button>
        </form>

        <div className="px-4 py-4">
          <p className="text-eyebrow text-muted-foreground">Popular</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => go(suggestion)}
                className={cn(
                  "focus-ring inline-flex min-h-11 items-center rounded-full border border-line px-3 text-xs text-ink transition-colors hover:bg-secondary",
                )}
              >
                {suggestion}
              </button>
            ))}
          </div>

          <p className="text-eyebrow mt-5 text-muted-foreground">Shop by device</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PHONE_MODELS.slice(0, 5).map((model) => (
              <button
                key={model.id}
                type="button"
                onClick={() => {
                  handleOpenChange(false);
                  router.push(`/shop?phone=${model.id}`);
                }}
                className="focus-ring inline-flex min-h-11 items-center rounded-full bg-secondary px-3 text-xs text-ink transition-colors hover:bg-accent"
              >
                {model.name}
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
