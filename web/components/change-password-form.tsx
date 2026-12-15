"use client";

import { useActionState } from "react";
import { Flash } from "@/components/flash";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import { changePassword } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/types";

export function ChangePasswordForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    changePassword,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <Flash error={state.error} success={state.success} />

      <PasswordInput
        id="current_password"
        name="current_password"
        label="Current password"
        autoComplete="current-password"
        placeholder="Enter your current password"
      />
      <PasswordInput
        id="new_password"
        name="new_password"
        label="New password"
        autoComplete="new-password"
        minLength={8}
        helper="Use at least 8 characters."
      />
      <PasswordInput
        id="confirm_password"
        name="confirm_password"
        label="Confirm new password"
        autoComplete="new-password"
        minLength={8}
      />

      <SubmitButton
        className="btn btn-dark"
        pendingText="Updating..."
      >
        Update password
      </SubmitButton>
    </form>
  );
}
