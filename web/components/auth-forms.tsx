"use client";

import { useActionState } from "react";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { login, register } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/types";

const primaryButton =
  "inline-flex w-full items-center justify-center rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60";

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
          className="input"
          placeholder="you@example.com"
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="input"
          placeholder="••••••••"
          required
        />
      </div>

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
          className="input"
          placeholder="you@example.com"
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          className="input"
          minLength={6}
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="confirm_password">
          Confirm password
        </label>
        <input
          id="confirm_password"
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          className="input"
          minLength={6}
          required
        />
      </div>

      <SubmitButton className={primaryButton} pendingText="Creating account...">
        Create account
      </SubmitButton>
    </form>
  );
}
