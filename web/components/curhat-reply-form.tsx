"use client";

import { useActionState, useState } from "react";
import { Reply } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { addCurhatComment } from "@/lib/actions/curhat";
import type { ActionResult } from "@/lib/types";

export function CurhatReplyForm({
  entryId,
  parentId,
}: {
  entryId: number;
  parentId: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState<ActionResult, FormData>(
    addCurhatComment,
    {},
  );
  const inputId = `curhat-reply-${parentId}`;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
      >
        <Reply size={13} aria-hidden="true" />
        Reply
      </button>
    );
  }

  return (
    <form action={formAction} className="mt-3 space-y-2">
      <input type="hidden" name="entry_id" value={entryId} />
      <input type="hidden" name="parent_id" value={parentId} />

      {state.error ? (
        <p className="text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}

      <label className="sr-only" htmlFor={inputId}>
        Reply
      </label>
      <textarea
        id={inputId}
        name="comment"
        className="input min-h-20"
        placeholder="Write a reply..."
        required
        autoFocus
      />

      <div className="flex items-center gap-2">
        <SubmitButton
          className="inline-flex items-center justify-center rounded-xl bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
          pendingText="Posting..."
        >
          Post reply
        </SubmitButton>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl px-3 py-2 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
