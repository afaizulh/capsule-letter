import { ViewTransition } from "react";

/**
 * Soft crossfade for route changes. Wrap each page's root element so the
 * browser animates between the outgoing and incoming content.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
