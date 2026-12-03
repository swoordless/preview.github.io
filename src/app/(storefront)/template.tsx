import type { ReactNode } from "react";

/**
 * Remounts on navigation, which gives each route a short entrance without
 * blocking the transition. Motion is disabled by the global reduced-motion rule.
 */
export default function StorefrontTemplate({
  children,
}: {
  children: ReactNode;
}) {
  return <div className="page-enter">{children}</div>;
}
