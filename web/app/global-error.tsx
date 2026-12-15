"use client";

import { useEffect } from "react";
import { isDeploymentSkewError, reloadForNewDeployment } from "@/lib/recover";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
}) {
  const skew = isDeploymentSkewError(error);

  useEffect(() => {
    if (skew) reloadForNewDeployment();
  }, [skew]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0a0a0a",
          color: "#fafafa",
          fontFamily:
            'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          padding: "2rem",
        }}
      >
        <main style={{ width: "100%", maxWidth: "26rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 700, margin: 0 }}>
            {skew ? "Updating to the latest version" : "Something went wrong"}
          </h1>
          <p
            style={{
              marginTop: "0.75rem",
              fontSize: "0.9rem",
              lineHeight: 1.6,
              color: "#a3a3a3",
            }}
          >
            {skew
              ? "A newer version of Capsule Letter was deployed. Reload to pick it up."
              : "Capsule Letter hit an unexpected error. Your saved letters and diary are safe."}
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem",
              justifyContent: "center",
              marginTop: "1.5rem",
            }}
          >
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                cursor: "pointer",
                borderRadius: "0.75rem",
                border: "none",
                background: "#c2410c",
                color: "#fff",
                padding: "0.65rem 1.1rem",
                fontSize: "0.875rem",
                fontWeight: 600,
              }}
            >
              Reload page
            </button>
            <button
              type="button"
              onClick={() => (typeof retry === "function" ? retry() : window.location.reload())}
              style={{
                cursor: "pointer",
                borderRadius: "0.75rem",
                border: "1px solid #404040",
                background: "transparent",
                color: "#fafafa",
                padding: "0.65rem 1.1rem",
                fontSize: "0.875rem",
                fontWeight: 600,
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                borderRadius: "0.75rem",
                border: "1px solid #404040",
                color: "#fafafa",
                padding: "0.65rem 1.1rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
