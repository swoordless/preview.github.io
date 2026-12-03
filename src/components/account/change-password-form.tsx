"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  errorPanel,
  fieldError,
  fieldInput,
  fieldLabel,
  settingsPrimaryAction,
} from "./form-styles";
import { postJson } from "./post-json";

const schema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(10, "Use at least 10 characters."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof schema>;

export function ChangePasswordForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function submit(values: Values) {
    setError(null);
    setSubmitting(true);
    try {
      const { ok, payload } = await postJson("/api/auth/change-password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      if (!ok) {
        setError(payload?.error ?? "Could not change your password. Please try again.");
        return;
      }
      // Changing the password revokes every session, including this one.
      router.push(payload?.redirectTo ?? "/account?notice=password-changed");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {error ? (
        <div role="alert" className={errorPanel}>
          {error}
        </div>
      ) : null}
      <form
        className="mt-4 space-y-3"
        onSubmit={form.handleSubmit(submit)}
        noValidate
      >
        <div>
          <label htmlFor="current-password" className={fieldLabel}>
            Current password
          </label>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            className={fieldInput}
            aria-invalid={form.formState.errors.currentPassword ? true : undefined}
            aria-describedby={
              form.formState.errors.currentPassword
                ? "current-password-error"
                : undefined
            }
            {...form.register("currentPassword")}
          />
          {form.formState.errors.currentPassword ? (
            <p id="current-password-error" role="alert" className={fieldError}>
              {form.formState.errors.currentPassword.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="new-password" className={fieldLabel}>
            New password
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            className={fieldInput}
            aria-invalid={form.formState.errors.newPassword ? true : undefined}
            aria-describedby={
              form.formState.errors.newPassword ? "new-password-error" : undefined
            }
            {...form.register("newPassword")}
          />
          {form.formState.errors.newPassword ? (
            <p id="new-password-error" role="alert" className={fieldError}>
              {form.formState.errors.newPassword.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="new-password-confirm" className={fieldLabel}>
            Confirm new password
          </label>
          <input
            id="new-password-confirm"
            type="password"
            autoComplete="new-password"
            className={fieldInput}
            aria-invalid={
              form.formState.errors.confirmPassword ? true : undefined
            }
            aria-describedby={
              form.formState.errors.confirmPassword
                ? "new-password-confirm-error"
                : undefined
            }
            {...form.register("confirmPassword")}
          />
          {form.formState.errors.confirmPassword ? (
            <p id="new-password-confirm-error" role="alert" className={fieldError}>
              {form.formState.errors.confirmPassword.message}
            </p>
          ) : null}
        </div>

        <button type="submit" disabled={submitting} className={settingsPrimaryAction}>
          {submitting ? "Changing password…" : "Change password"}
        </button>
      </form>
    </div>
  );
}
