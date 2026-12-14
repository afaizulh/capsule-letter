"use client";

import { useActionState } from "react";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { addCategory, addWord } from "@/lib/actions/admin";
import type { ActionResult } from "@/lib/types";

export function AddCategoryForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    addCategory,
    {},
  );

  return (
    <form action={formAction} className="space-y-3">
      <Flash error={state.error} success={state.success} />
      <div className="flex gap-2">
        <input
          name="name"
          className="input"
          placeholder="New category name"
          required
        />
        <SubmitButton
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
          pendingText="Adding..."
        >
          Add
        </SubmitButton>
      </div>
    </form>
  );
}

export function AddWordForm() {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    addWord,
    {},
  );

  return (
    <form action={formAction} className="space-y-3">
      <Flash error={state.error} success={state.success} />
      <div className="flex gap-2">
        <input
          name="word"
          className="input"
          placeholder="New forbidden word"
          required
        />
        <SubmitButton
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          pendingText="Adding..."
        >
          Add word
        </SubmitButton>
      </div>
    </form>
  );
}
