import { CircleAlert, CircleCheck } from "lucide-react";

export function Flash({
  error,
  success,
}: {
  error?: string | null;
  success?: string | null;
}) {
  if (!error && !success) return null;

  const isError = Boolean(error);

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
        isError
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-green-200 bg-green-50 text-green-700"
      }`}
    >
      {isError ? (
        <CircleAlert size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
      ) : (
        <CircleCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
      )}
      <span>{error ?? success}</span>
    </div>
  );
}
