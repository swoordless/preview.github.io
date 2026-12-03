import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";

import { ChangePasswordForm } from "@/components/account/change-password-form";
import { actionPill } from "@/components/account/form-styles";
import { ProfileForm } from "@/components/account/profile-form";
import { SettingsCard } from "@/components/account/settings-card";
import { SignOutButton } from "@/components/account/sign-out-button";
import { ContentPage } from "@/components/storefront/content-page";
import { getAccountSettings, passwordCardMode } from "@/lib/account/settings";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Account settings",
  description: "Manage your Foldren details, delivery address, and password.",
  alternates: { canonical: "/account/settings" },
  robots: { index: false, follow: true },
};

export default async function AccountSettingsPage() {
  const user = await requireUser("/account/settings");
  const settings = (await getAccountSettings(user.id)) ?? {
    name: user.name,
    email: user.email,
    phone: "",
    shippingAddress: null,
  };
  const passwordMode = passwordCardMode(user.hasPassword);

  return (
    <ContentPage
      eyebrow="Account"
      title="Settings"
      description="Manage the details on your account, the address we ship to, and the password you use to sign in."
      meta="Your changes apply to future orders."
      aside={
        <div>
          <p className="text-eyebrow text-muted-foreground">Signed in as</p>
          <p className="mt-3 break-all text-sm font-medium text-ink">
            {user.email}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Member since{" "}
            {user.createdAt.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </p>
          <div className="mt-5">
            <SignOutButton />
          </div>
        </div>
      }
    >
      <ProfileForm initial={settings} />

      <SettingsCard
        icon={<KeyRound className="size-4" strokeWidth={1.6} />}
        title="Password"
        description="Use at least 10 characters. Changing it signs out every session and sends a security notice to your inbox."
      >
        {passwordMode === "form" ? (
          <ChangePasswordForm />
        ) : (
          <div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              You signed in with Google, so there is no Foldren password to
              change here. Contact support if you want to add one later.
            </p>
            <Link href="/contact" className={`${actionPill} mt-4`}>
              Contact support
            </Link>
          </div>
        )}
      </SettingsCard>
    </ContentPage>
  );
}
