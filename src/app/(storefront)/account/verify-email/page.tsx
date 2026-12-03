import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type SearchValue = string | string[] | undefined;

function first(value: SearchValue): string | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

/** Legacy link compatibility: keep old emails working on the canonical route. */
export default async function LegacyVerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: SearchValue;
    delivery?: SearchValue;
    next?: SearchValue;
  }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();

  for (const key of ["token", "delivery", "next"] as const) {
    const value = first(params[key]);
    if (value) query.set(key, value);
  }

  const suffix = query.size > 0 ? `?${query.toString()}` : "";
  redirect(`/verify-email${suffix}`);
}
