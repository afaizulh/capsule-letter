"use client";

import { useEffect } from "react";
import { isDeploymentSkewError, reloadForNewDeployment } from "@/lib/recover";

export default function AppError({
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
    <div className="grid min-h-[70vh] place-items-center px-4 py-12">
      <div className="card w-full max-w-md p-8 text-center">
        <h1 className="text-xl font-bold tracking-tight">
          {skew ? "Updating to the latest version" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          {skew
            ? "A newer version of Capsule Letter was deployed. Reload to pick it up."
            : "This page hit an unexpected error. Your saved letters and diary are safe."}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-primary w-full sm:w-auto"
          >
            Reload page
          </button>
          <button
            type="button"
            onClick={() => (typeof retry === "function" ? retry() : window.location.reload())}
            className="btn btn-secondary w-full sm:w-auto"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}
