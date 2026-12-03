"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { MapPin, UserRound } from "lucide-react";

import {
  fieldInput,
  fieldLabel,
  settingsErrorText,
  settingsPrimaryAction,
} from "./form-styles";
import { postJson } from "./post-json";
import { SettingsCard } from "./settings-card";
import type { AccountSettings } from "@/lib/account/settings";
import { accountProfileSchema } from "@/lib/account/validation";
import { COUNTRY_OPTIONS, isKnownCountry } from "@/lib/commerce/countries";

type Values = z.input<typeof accountProfileSchema>;

function defaultValues(initial: AccountSettings): Values {
  const address = initial.shippingAddress;
  return {
    name: initial.name,
    phone: initial.phone,
    shippingAddress: {
      firstName: address?.firstName ?? "",
      lastName: address?.lastName ?? "",
      addressLine1: address?.addressLine1 ?? "",
      addressLine2: address?.addressLine2 ?? "",
      city: address?.city ?? "",
      state: address?.state ?? "",
      postCode: address?.postCode ?? "",
      country: address?.country ?? "US",
      phone: address?.phone ?? "",
    },
  };
}

function Field({
  label,
  htmlFor,
  error,
  children,
  full = false,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
  full?: boolean;
}) {
  return (
    <div className={full ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <label htmlFor={htmlFor} className={fieldLabel}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Personal details and default shipping address in one atomic save. */
export function ProfileForm({ initial }: { initial: AccountSettings }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(accountProfileSchema),
    defaultValues: defaultValues(initial),
    mode: "onBlur",
  });

  async function submit(values: Values) {
    setStatus(null);
    setError(null);
    setSubmitting(true);
    try {
      const result = await postJson("/api/account/profile", values);
      if (!result.ok) {
        setError(result.payload?.error ?? "Could not save your settings. Please try again.");
        return;
      }
      setStatus("Settings saved.");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const errors = form.formState.errors;
  const addressErrors = errors.shippingAddress;
  const currentCountry = defaultValues(initial).shippingAddress.country;
  const countryOptions =
    currentCountry && !isKnownCountry(currentCountry)
      ? [{ code: currentCountry, name: currentCountry }, ...COUNTRY_OPTIONS]
      : COUNTRY_OPTIONS;

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate>
      <SettingsCard
        icon={<UserRound className="size-4" strokeWidth={1.6} />}
        title="Personal details"
        description="Used for your account, order confirmations, and support."
      >
        {status ? (
          <p role="status" className="mb-4 rounded-md border border-line bg-paper px-3 py-2.5 text-sm text-ink">
            {status}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className={settingsErrorText}>
            {error}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            htmlFor="profile-name"
            error={errors.name?.message}
          >
            <input
              id="profile-name"
              type="text"
              autoComplete="name"
              className={fieldInput}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
              {...form.register("name")}
            />
          </Field>
          <Field
            label="Phone number — optional"
            htmlFor="profile-phone"
            error={errors.phone?.message}
          >
            <input
              id="profile-phone"
              type="tel"
              autoComplete="tel"
              className={fieldInput}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? "profile-phone-error" : undefined}
              {...form.register("phone")}
            />
          </Field>
          <Field label="Email address" htmlFor="profile-email" full>
            <input
              id="profile-email"
              type="email"
              value={initial.email}
              readOnly
              className={fieldInput}
              aria-describedby="profile-email-hint"
            />
            <p id="profile-email-hint" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Email changes are handled by support so we can verify ownership.{" "}
              <Link href="/contact" className="focus-ring rounded-sm underline underline-offset-4">
                Contact support
              </Link>
              .
            </p>
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard
        icon={<MapPin className="size-4" strokeWidth={1.6} />}
        title="Shipping address"
        description="Saved on your account and used to prefill checkout. You can still edit it for any single order."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="First name"
            htmlFor="address-first-name"
            error={addressErrors?.firstName?.message}
          >
            <input
              id="address-first-name"
              type="text"
              autoComplete="given-name"
              className={fieldInput}
              aria-invalid={addressErrors?.firstName ? true : undefined}
              {...form.register("shippingAddress.firstName")}
            />
          </Field>
          <Field
            label="Last name"
            htmlFor="address-last-name"
            error={addressErrors?.lastName?.message}
          >
            <input
              id="address-last-name"
              type="text"
              autoComplete="family-name"
              className={fieldInput}
              aria-invalid={addressErrors?.lastName ? true : undefined}
              {...form.register("shippingAddress.lastName")}
            />
          </Field>
          <Field
            label="Address line 1"
            htmlFor="address-line-1"
            error={addressErrors?.addressLine1?.message}
            full
          >
            <input
              id="address-line-1"
              type="text"
              autoComplete="address-line1"
              className={fieldInput}
              aria-invalid={addressErrors?.addressLine1 ? true : undefined}
              {...form.register("shippingAddress.addressLine1")}
            />
          </Field>
          <Field
            label="Address line 2 — optional"
            htmlFor="address-line-2"
            error={addressErrors?.addressLine2?.message}
            full
          >
            <input
              id="address-line-2"
              type="text"
              autoComplete="address-line2"
              className={fieldInput}
              aria-invalid={addressErrors?.addressLine2 ? true : undefined}
              {...form.register("shippingAddress.addressLine2")}
            />
          </Field>
          <Field label="City" htmlFor="address-city" error={addressErrors?.city?.message}>
            <input
              id="address-city"
              type="text"
              autoComplete="address-level2"
              className={fieldInput}
              aria-invalid={addressErrors?.city ? true : undefined}
              {...form.register("shippingAddress.city")}
            />
          </Field>
          <Field
            label="State / region — optional"
            htmlFor="address-state"
            error={addressErrors?.state?.message}
          >
            <input
              id="address-state"
              type="text"
              autoComplete="address-level1"
              className={fieldInput}
              aria-invalid={addressErrors?.state ? true : undefined}
              {...form.register("shippingAddress.state")}
            />
          </Field>
          <Field
            label="Postal code"
            htmlFor="address-post-code"
            error={addressErrors?.postCode?.message}
          >
            <input
              id="address-post-code"
              type="text"
              autoComplete="postal-code"
              className={fieldInput}
              aria-invalid={addressErrors?.postCode ? true : undefined}
              {...form.register("shippingAddress.postCode")}
            />
          </Field>
          <Field
            label="Country"
            htmlFor="address-country"
            error={addressErrors?.country?.message}
          >
            <select
              id="address-country"
              autoComplete="country"
              className={fieldInput}
              aria-invalid={addressErrors?.country ? true : undefined}
              aria-describedby={
                addressErrors?.country ? "address-country-error" : undefined
              }
              {...form.register("shippingAddress.country")}
            >
              {currentCountry ? null : <option value="">Select a country</option>}
              {countryOptions.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Delivery phone — optional"
            htmlFor="address-phone"
            error={addressErrors?.phone?.message}
          >
            <input
              id="address-phone"
              type="tel"
              autoComplete="tel"
              className={fieldInput}
              aria-invalid={addressErrors?.phone ? true : undefined}
              {...form.register("shippingAddress.phone")}
            />
          </Field>
        </div>

        <label className="mt-5 flex items-start gap-3 rounded-xl border border-line bg-paper px-4 py-3">
          <input
            type="checkbox"
            checked
            readOnly
            aria-describedby="address-default-hint"
            className="mt-0.5 size-4 shrink-0 accent-ink"
          />
          <span className="text-xs leading-relaxed text-ink">
            <span className="block font-semibold">Use this as my default shipping address</span>
            <span id="address-default-hint" className="mt-1 block text-muted-foreground">
              Fills checkout for you. Every order stays editable before payment.
            </span>
          </span>
        </label>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Saved details are private to your account.
          </p>
          <button type="submit" disabled={submitting} className={settingsPrimaryAction}>
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </SettingsCard>
    </form>
  );
}

export default ProfileForm;
