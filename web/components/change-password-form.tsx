"use client";

import { useActionState } from "react";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { changePassword } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/types";

function PasswordField({
  id,
  name,
  label,
  autoComplete,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="password"
        autoComplete={autoComplete}
        minLength={id === "current_password" ? undefined : 8}
        className="input"
        required
      />
    </div>
  );
}

export function ChangePasswordForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    changePassword,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <Flash error={state.error} success={state.success} />

      <PasswordField
        id="current_password"
        name="current_password"
        label="Current password"
        autoComplete="current-password"
      />
      <PasswordField
        id="new_password"
        name="new_password"
        label="New password"
        autoComplete="new-password"
      />
      <PasswordField
        id="confirm_password"
        name="confirm_password"
        label="Confirm new password"
        autoComplete="new-password"
      />

      <SubmitButton
        className="inline-flex items-center justify-center rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
        pendingText="Updating..."
      >
        Update password
      </SubmitButton>
    </form>
  );
}
