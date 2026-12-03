import type { ReactNode } from "react";

import { businessAddressLine, businessConfig, missingBusinessDetails } from "@/lib/config/business";

/**
 * Business identity block.
 *
 * Missing facts are shown as an explicit, visibly marked placeholder. This is
 * deliberate: a store must not display a company registration number or address
 * it has not confirmed, and a visitor should be able to tell the difference
 * between "not published" and a real detail.
 */

export function LegalPlaceholder({ label }: { label: string }) {
  return (
    <span
      className="inline-flex items-baseline gap-1 rounded-sm bg-paper px-1.5 py-0.5 text-[0.9em] text-ink/80"
      title="Not provided yet. This placeholder must be completed by the store owner."
    >
      <span aria-hidden="true" className="text-stone-ink">
        ⟦
      </span>
      {label}
      <span aria-hidden="true" className="text-stone-ink">
        ⟧
      </span>
      <span className="sr-only"> (to be confirmed)</span>
    </span>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[0.6875rem] tracking-[0.08em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

export function BusinessDetails({ compact = false }: { compact?: boolean }) {
  const address = businessAddressLine();
  const missing = missingBusinessDetails();

  return (
    <div>
      <dl className={compact ? "space-y-3" : "grid gap-4 sm:grid-cols-2"}>
        <Row label="Store">{businessConfig.storeName}</Row>
        <Row label="Legal entity">
          {businessConfig.legalName ?? <LegalPlaceholder label="Legal business name" />}
        </Row>
        <Row label="Address">
          {address ?? <LegalPlaceholder label="Business address" />}
        </Row>
        <Row label="Country of establishment">
          {businessConfig.country ?? <LegalPlaceholder label="Country" />}
        </Row>
        <Row label="Contact">
          <a
            href={`mailto:${businessConfig.email}`}
            className="focus-ring rounded-sm underline underline-offset-4 hover:text-brand"
          >
            {businessConfig.email}
          </a>
        </Row>
        {businessConfig.phone ? <Row label="Phone">{businessConfig.phone}</Row> : null}
        {businessConfig.registrationNumber ? (
          <Row label="Registration number">{businessConfig.registrationNumber}</Row>
        ) : (
          <Row label="Registration number">
            <LegalPlaceholder label="if applicable" />
          </Row>
        )}
        {businessConfig.taxId ? (
          <Row label="Tax / VAT ID">{businessConfig.taxId}</Row>
        ) : (
          <Row label="Tax / VAT ID">
            <LegalPlaceholder label="if applicable" />
          </Row>
        )}
        {businessConfig.supportHours ? (
          <Row label="Support hours">{businessConfig.supportHours}</Row>
        ) : null}
      </dl>

      {missing.length > 0 ? (
        <p className="mt-4 rounded-xl border border-line bg-paper px-3 py-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
          <strong className="font-medium text-ink">Not yet configured:</strong>{" "}
          {missing.join(", ")}. These placeholders are intentional and must be
          completed by the store owner before launch.
        </p>
      ) : null}
    </div>
  );
}
