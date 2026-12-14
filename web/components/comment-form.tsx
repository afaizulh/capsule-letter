"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { RichTextEditor } from "@/components/rich-text-editor";
import { addComment } from "@/lib/actions/social";
import type { ActionResult } from "@/lib/types";

export function CommentForm({ letterId }: { letterId: number }) {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    addComment,
    {},
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="letter_id" value={letterId} />
      {state.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
      <RichTextEditor name="comment" label="Comment" minHeight="min-h-24" />
      <SubmitButton
        className="inline-flex items-center justify-center rounded-xl bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
        pendingText="Posting..."
      >
        Post comment
      </SubmitButton>
    </form>
  );
}
