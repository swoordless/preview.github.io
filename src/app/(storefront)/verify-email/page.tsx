import type { Metadata } from "next";

import { VerifyEmailForm } from "@/components/account/verify-email-form";
import { needsEmailVerification } from "@/lib/auth/verification-access";
import { safeNextPath } from "@/lib/auth/paths";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Verify your email address",
  description: "Confirm the email address on your Foldren account.",
  alternates: { canonical: "/verify-email" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type SearchValue = string | string[] | undefined;

function first(value: SearchValue): string | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: SearchValue;
    delivery?: SearchValue;
    next?: SearchValue;
  }>;
}) {
  const params = await searchParams;
  const token = first(params.token);
  const deliveryValue = first(params.delivery);
  const delivery =
    deliveryValue === "sent" || deliveryValue === "failed" ? deliveryValue : null;
  const next = safeNextPath(first(params.next));

  const user = await getSessionUser();
  const initiallyVerified = user ? !needsEmailVerification(user) : false;

  return (
    <main className="flex min-h-[70svh] justify-center bg-white px-5 py-14 sm:py-20">
      <VerifyEmailForm
        token={token}
        email={user?.email ?? null}
        delivery={delivery}
        next={next}
        initiallyVerified={initiallyVerified}
      />
    </main>
  );
}
