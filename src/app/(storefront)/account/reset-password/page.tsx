import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/account/reset-password-form";

export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Set a new password for your Foldren account using your reset link.",
  alternates: { canonical: "/account/reset-password" },
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.token) ? params.token[0] : params.token;

  return (
    <div className="flex min-h-[70svh] justify-center bg-white px-5 py-14 sm:py-20">
      <ResetPasswordForm token={raw ?? null} />
    </div>
  );
}
