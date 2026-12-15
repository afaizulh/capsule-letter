"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

export function ConfirmForm({
  action,
  hidden,
  confirmMessage,
  children,
  className,
  label,
}: {
  action: (formData: FormData) => Promise<any>;
  hidden: Record<string, string | number>;
  confirmMessage: string;
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    if (!window.confirm(confirmMessage)) return;

    startTransition(async () => {
      await action(formData);
      router.refresh();
    });
  }

  return (
    <form action={handleSubmit}>
      {Object.entries(hidden).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      <button
        type="submit"
        className={`${className} ${isPending ? "opacity-50 cursor-wait" : ""}`}
        aria-label={label}
        disabled={isPending}
      >
        {isPending ? (
          <span className="animate-spin inline-block h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
        ) : (
          children
        )}
      </button>
    </form>
  );
}
