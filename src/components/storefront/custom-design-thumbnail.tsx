"use client";

import { useEffect, useState } from "react";

import type { CustomDesignRef } from "@/lib/custom-design/types";
import { cn } from "@/lib/utils";

interface CustomDesignThumbnailProps {
  design?: CustomDesignRef;
  className?: string;
}

interface LoadedPreview {
  token: string;
  url: string;
}

/**
 * Fetches a private artwork preview through an authenticated POST route. The
 * capability token never enters a URL; the response is held only in a browser
 * object URL and revoked as soon as the component unmounts or the design changes.
 */
export function CustomDesignThumbnail({
  design,
  className,
}: CustomDesignThumbnailProps) {
  const [preview, setPreview] = useState<LoadedPreview | null>(null);
  const token = design?.token;
  const src = preview && token && preview.token === token ? preview.url : null;

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    if (!token) return;

    const controller = new AbortController();

    void (async () => {
      try {
        const response = await fetch("/api/custom-design/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          signal: controller.signal,
        });
        if (!response.ok) return;

        const blob = await response.blob();
        if (cancelled) return;

        objectUrl = URL.createObjectURL(blob);
        setPreview({ token, url: objectUrl });
      } catch {
        // A preview is a convenience; the file name remains available.
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token]);

  if (!src) {
    return <div className={cn("bg-secondary", className)} aria-hidden="true" />;
  }

  if (design?.contentType === "application/pdf") {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-1 bg-secondary text-[0.625rem] uppercase tracking-[0.12em] text-muted-foreground",
          className,
        )}
      >
        <span>PDF</span>
        <span className="max-w-full truncate px-1 text-[0.5625rem] normal-case tracking-normal">
          {design.filename}
        </span>
      </div>
    );
  }

  return (
    // The preview is a fetched object URL, not a remote optimizer source.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`Uploaded design: ${design?.filename ?? "artwork"}`}
      className={cn("object-contain", className)}
    />
  );
}
