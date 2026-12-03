import type { ReactNode } from "react";

interface SettingsCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}

/** Rounded account card matching the admin and checkout presentation. */
export function SettingsCard({
  icon,
  title,
  description,
  children,
}: SettingsCardProps) {
  return (
    <section className="mb-4 overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex gap-3 border-b border-line px-5 py-5 sm:px-6">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-paper text-stone"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-medium tracking-[-0.02em] text-ink">
            {title}
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}
