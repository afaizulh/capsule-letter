"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export function PasswordInput({
  id,
  name,
  label,
  autoComplete,
  placeholder,
  minLength,
  helper,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete?: string;
  placeholder?: string;
  minLength?: number;
  helper?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          placeholder={placeholder}
          aria-describedby={helper ? `${id}-helper` : undefined}
          className="input pr-12"
          required
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-neutral-500 transition-colors hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-strong"
        >
          {visible ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      </div>
      {helper ? (
        <p id={`${id}-helper`} className="mt-1.5 text-xs text-neutral-500">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
