"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { useConsent } from "@/components/consent/consent-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CONSENT_CATEGORIES,
  CONSENT_CATEGORY_META,
} from "@/lib/consent/types";
import type { ConsentPreferences } from "@/lib/consent/types";

/**
 * The two consent surfaces.
 *
 * The banner is intentionally non-modal: a first-visit modal that traps focus
 * is a known accessibility problem, and there is a real "reject" button, so the
 * visitor is never forced through a wall. It is announced with `role="dialog"`
 * and labelled by its heading; every action is a normal, focusable button.
 *
 * The settings dialog *is* modal, because changing an existing permission is a
 * deliberate act. It uses the shared Dialog primitive, which handles focus
 * containment, Escape and returning focus to the trigger.
 */

function CategoryRow({
  category,
  checked,
  disabled,
  onChange,
  describedBy,
}: {
  category: (typeof CONSENT_CATEGORIES)[number];
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  describedBy: string;
}) {
  const meta = CONSENT_CATEGORY_META[category];

  return (
    <label className="flex cursor-pointer items-start gap-3 border-t border-line py-3.5 first:border-t-0 first:pt-0 last:pb-0">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        aria-describedby={describedBy}
        className="mt-0.5 size-4 shrink-0 accent-[#1e1e1c] disabled:opacity-70"
      />
      <span className="min-w-0">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-medium text-ink">{meta.label}</span>
          <span className="text-[0.6875rem] tracking-[0.08em] text-muted-foreground uppercase">
            {meta.required ? "Required" : "Optional"}
          </span>
        </span>
        <span id={describedBy} className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
          {meta.detail}
        </span>
      </span>
    </label>
  );
}

/**
 * Rendered only while the modal is open. Initialising the draft from the saved
 * preferences in `useState` means it is always fresh on each open, with no
 * effect that resets state after mount.
 */
function CookieSettingsContent({
  baseId,
  preferences,
  record,
  closeSettings,
}: {
  baseId: string;
  preferences: ConsentPreferences;
  record: ReturnType<typeof useConsent>["record"];
  closeSettings: () => void;
}) {
  const { savePreferences, acceptAll, rejectOptional, withdraw } = useConsent();
  const [draft, setDraft] = useState({
    functional: preferences.functional,
    analytics: preferences.analytics,
    marketing: preferences.marketing,
  });

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-[min(32rem,calc(100%-2rem))] overflow-y-auto p-5 sm:p-6">
      <DialogTitle className="text-[1.125rem] tracking-[-0.02em]">
        Cookie settings
      </DialogTitle>
      <DialogDescription>
        Choose which optional categories Foldren may use. Strictly necessary
        storage is always on because the store cannot operate without it.
      </DialogDescription>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          savePreferences(draft, "settings");
        }}
        className="mt-1"
      >
        <fieldset>
          <legend className="sr-only">Cookie categories</legend>

          <div className="flex items-start gap-3 rounded-xl bg-paper p-3.5">
            <input
              type="checkbox"
              checked
              disabled
              aria-describedby={`${baseId}-necessary`}
              className="mt-0.5 size-4 shrink-0 accent-[#1e1e1c]"
            />
            <span className="min-w-0">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-medium text-ink">
                  {CONSENT_CATEGORY_META.necessary.label}
                </span>
                <span className="text-[0.6875rem] tracking-[0.08em] text-muted-foreground uppercase">
                  Required
                </span>
              </span>
              <span
                id={`${baseId}-necessary`}
                className="mt-0.5 block text-xs leading-relaxed text-muted-foreground"
              >
                {CONSENT_CATEGORY_META.necessary.detail}
              </span>
            </span>
          </div>

          <div className="mt-3">
            <CategoryRow
              category="functional"
              checked={draft.functional}
              onChange={(functional) => setDraft((value) => ({ ...value, functional }))}
              describedBy={`${baseId}-functional`}
            />
            <CategoryRow
              category="analytics"
              checked={draft.analytics}
              onChange={(analytics) => setDraft((value) => ({ ...value, analytics }))}
              describedBy={`${baseId}-analytics`}
            />
            <CategoryRow
              category="marketing"
              checked={draft.marketing}
              onChange={(marketing) => setDraft((value) => ({ ...value, marketing }))}
              describedBy={`${baseId}-marketing`}
            />
          </div>
        </fieldset>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button
            type="submit"
            className="focus-ring inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Save preferences
          </button>
          <button
            type="button"
            onClick={() => acceptAll("settings")}
            className="focus-ring inline-flex h-11 items-center justify-center rounded-full border border-control bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
          >
            Accept all
          </button>
          <button
            type="button"
            onClick={() => rejectOptional("settings")}
            className="focus-ring inline-flex h-11 items-center justify-center rounded-full border border-control bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
          >
            Reject optional
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => withdraw("settings")}
            className="focus-ring inline-flex min-h-11 items-center rounded-sm text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-ink"
          >
            Withdraw all optional consent
          </button>
          <button
            type="button"
            onClick={closeSettings}
            className="focus-ring inline-flex min-h-11 items-center rounded-sm text-xs font-medium text-ink underline underline-offset-4 transition-colors hover:text-ink"
          >
            Back to the store
          </button>
        </div>

        {record ? (
          <p className="mt-3 text-[0.6875rem] leading-relaxed text-muted-foreground">
            Last choice: {new Date(record.decidedAt).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · Policy version {record.policyVersion}
          </p>
        ) : null}
      </form>
    </DialogContent>
  );
}

export function CookieConsent() {
  const {
    bannerOpen,
    settingsOpen,
    acceptAll,
    rejectOptional,
    preferences,
    record,
    closeSettings,
    openSettings,
  } = useConsent();

  const baseId = useId();

  if (!bannerOpen && !settingsOpen) return null;

  return (
    <>
      {bannerOpen ? (
        <div
          role="dialog"
          aria-labelledby={`${baseId}-banner-title`}
          aria-describedby={`${baseId}-banner-text`}
          className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl rounded-2xl border border-line bg-white/95 p-5 shadow-[0_20px_60px_rgba(20,19,17,0.18)] backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-6"
        >
          <h2
            id={`${baseId}-banner-title`}
            className="text-[1.0625rem] font-medium tracking-[-0.02em] text-ink"
          >
            Cookies at Foldren
          </h2>
          <p
            id={`${baseId}-banner-text`}
            className="mt-1.5 max-w-xl text-pretty text-[0.8125rem] leading-relaxed text-muted-foreground"
          >
            We use essential storage to keep your cart and sign-in working. With
            your permission we would also like to measure which pages help and
            which do not. Nothing optional is on until you choose.{" "}
            <Link href="/cookies" className="underline underline-offset-4 hover:text-ink">
              Cookie policy
            </Link>
            .
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => acceptAll("banner")}
              className="focus-ring inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Accept all
            </button>
            <button
              type="button"
              onClick={() => rejectOptional("banner")}
              className="focus-ring inline-flex h-11 items-center justify-center rounded-full border border-control bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-secondary"
            >
              Reject optional
            </button>
            <button
              type="button"
              onClick={() => openSettings()}
              className="focus-ring inline-flex h-11 items-center justify-center rounded-full px-4 text-sm font-medium text-ink underline-offset-4 transition-colors hover:bg-secondary sm:underline"
            >
              Customise preferences
            </button>
          </div>

          <p className="mt-3 text-[0.6875rem] leading-relaxed text-muted-foreground">
            Strictly necessary storage stays on. You can change or withdraw your
            choice at any time from “Cookie settings” in the footer.
          </p>
        </div>
      ) : null}

      <Dialog open={settingsOpen} onOpenChange={(open) => (open ? undefined : closeSettings())}>
        {settingsOpen ? (
          <CookieSettingsContent
            baseId={baseId}
            preferences={preferences}
            record={record}
            closeSettings={closeSettings}
          />
        ) : null}
      </Dialog>
    </>
  );
}

export function CookieSettingsButton({ className }: { className?: string }) {
  const { openSettings } = useConsent();
  return (
    <button
      type="button"
      onClick={openSettings}
      className={
        className ??
        "focus-ring inline-flex min-h-11 min-w-6 items-center rounded-sm text-[0.8125rem] text-ink/80 transition-colors hover:text-ink"
      }
    >
      Cookie settings
    </button>
  );
}
