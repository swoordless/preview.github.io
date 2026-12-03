import type { ReactNode } from "react";
import Link from "next/link";

import {
  POLICY_LAST_UPDATED_BY_KEY,
  POLICY_VERSIONS,
  type PolicyKey,
} from "@/lib/legal/policies";

/**
 * Shared chrome for the policy pages: a draft notice, a version line and a
 * cross-links block. Kept together so the four policies cannot drift apart.
 */

export function LegalReviewNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="not-prose mb-8 rounded-2xl border border-line bg-paper px-4 py-3.5">
      <p className="text-[0.6875rem] tracking-[0.08em] text-muted-foreground uppercase">
        Draft for review
      </p>
      <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink/80">
        {children ??
          "This policy is a working draft prepared for this store. It is not legal advice and has not been reviewed by a qualified lawyer. It describes current practice only where that practice is implemented."}
      </p>
    </div>
  );
}

export function PolicyVersion({ policy }: { policy: PolicyKey }) {
  return (
    <p className="not-prose mt-10 border-t border-line pt-4 text-xs leading-relaxed text-muted-foreground">
      Version {POLICY_VERSIONS[policy]} · Last updated{" "}
      {POLICY_LAST_UPDATED_BY_KEY[policy]}. If we change how we handle personal
      data or orders, this page is updated and the version above changes.
    </p>
  );
}

const OTHER_POLICIES: Array<{ key: PolicyKey; label: string; href: string }> = [
  { key: "privacy", label: "Privacy policy", href: "/privacy" },
  { key: "terms", label: "Terms & conditions", href: "/terms" },
  { key: "cookies", label: "Cookie policy", href: "/cookies" },
  { key: "refunds", label: "Refund policy", href: "/refund-policy" },
];

export function RelatedPolicies({ current }: { current: PolicyKey }) {
  return (
    <nav aria-label="Other policies" className="not-prose mt-8">
      <p className="text-eyebrow text-muted-foreground">Other policies</p>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        {OTHER_POLICIES.filter((policy) => policy.key !== current).map((policy) => (
          <li key={policy.key}>
            <Link
              href={policy.href}
              className="focus-ring inline-flex min-h-11 items-center rounded-sm text-[0.8125rem] text-ink underline-offset-4 hover:underline"
            >
              {policy.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
