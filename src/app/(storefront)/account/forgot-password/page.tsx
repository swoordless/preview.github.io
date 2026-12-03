import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/components/account/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot your password",
  description: "Request a secure, single-use link to reset your Foldren password.",
  alternates: { canonical: "/account/forgot-password" },
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-[70svh] justify-center bg-white px-5 py-14 sm:py-20">
      <ForgotPasswordForm />
    </div>
  );
}
