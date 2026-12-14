"use client";

export function ConfirmForm({
  action,
  hidden,
  confirmMessage,
  children,
  className,
  label,
}: {
  action: (formData: FormData) => void;
  hidden: Record<string, string | number>;
  confirmMessage: string;
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {Object.entries(hidden).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      <button type="submit" className={className} aria-label={label}>
        {children}
      </button>
    </form>
  );
}
