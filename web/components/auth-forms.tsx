"use client";

import { useActionState } from "react";
import { Flash } from "@/components/flash";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import { login, register } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/types";

const primaryButton = "btn btn-primary w-full";

function RememberMe({ defaultChecked = true }: { defaultChecked?: boolean }) {
  return (
    <label
      htmlFor="remember_me"
      className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-600"
    >
      <input
        id="remember_me"
        name="remember_me"
        type="checkbox"
        value="1"
        defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-neutral-300 accent-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2"
      />
      Stay signed in for 30 days on this device
    </label>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(login, {});

  return (
    <form action={formAction} className="space-y-4">
      <Flash error={state.error} success={state.success} />

      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          className="input"
          placeholder="you@example.com"
          required
        />
      </div>

      <PasswordInput
        id="password"
        name="password"
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
      />

      <RememberMe />

      <SubmitButton className={primaryButton} pendingText="Logging in...">
        Log in
      </SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    register,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <Flash error={state.error} success={state.success} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="first_name">
            First name
          </label>
          <input
            id="first_name"
            name="first_name"
            className="input"
            autoComplete="given-name"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="last_name">
            Last name
          </label>
          <input
            id="last_name"
            name="last_name"
            className="input"
            autoComplete="family-name"
            required
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          className="input"
          placeholder="you@example.com"
          required
        />
      </div>

      <PasswordInput
        id="password"
        name="password"
        label="Password"
        autoComplete="new-password"
        minLength={6}
        helper="Use at least 6 characters."
      />

      <PasswordInput
        id="confirm_password"
        name="confirm_password"
        label="Confirm password"
        autoComplete="new-password"
        minLength={6}
      />

      <RememberMe />

      <SubmitButton className={primaryButton} pendingText="Creating account...">
        Create account
      </SubmitButton>
    </form>
  );
}
