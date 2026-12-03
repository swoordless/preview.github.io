/** Shared class strings for account/email forms. All form fields use the same pill. */

export const fieldInput =
  "focus-ring h-12 w-full rounded-full border border-control bg-white px-5 text-sm text-ink outline-none transition-colors placeholder:text-muted-foreground hover:border-ink/60";
export const fieldLabel = "mb-1.5 block text-xs leading-relaxed text-muted-foreground";
export const fieldError = "mt-1.5 text-xs text-destructive";

/** Shared visual tokens for the dark rounded pill used by Save changes. */
const pillBase =
  "items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground no-underline";
export const actionPill = `focus-ring inline-flex h-11 ${pillBase} transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60`;
export const primaryAction = `${actionPill} w-full`;

export const settingsPrimaryAction = actionPill;
export const inlineLink =
  "focus-ring rounded-sm font-medium text-ink underline-offset-4 hover:underline";
export const errorPanel =
  "mt-6 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive";
/** Settings save feedback is plain destructive text, not a field-like panel. */
export const settingsErrorText = "mb-4 text-sm leading-relaxed text-destructive";
export const statusPanel =
  "mt-6 rounded-md border border-line bg-paper px-3 py-2.5 text-sm leading-relaxed text-ink";
export const pageTitle =
  "text-center text-[2rem] leading-tight font-semibold tracking-[-0.04em] text-ink";
export const pageIntro = "mt-2 text-center text-sm text-muted-foreground";
