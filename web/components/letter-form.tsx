"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Flash } from "@/components/flash";
import { RichTextEditor } from "@/components/rich-text-editor";
import { SubmitButton } from "@/components/submit-button";
import type { ActionResult, Category } from "@/lib/types";

type FormAction = (
  state: ActionResult,
  formData: FormData,
) => Promise<ActionResult>;

export interface LetterDefaults {
  id?: number;
  title?: string;
  content?: string;
  category_id?: number | null;
  unlock_date?: string;
  is_public?: boolean;
  attachmentName?: string | null;
}

export function LetterForm({
  action,
  categories,
  defaults,
  mode,
}: {
  action: FormAction;
  categories: Category[];
  defaults?: LetterDefaults;
  mode: "create" | "edit";
}) {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    action,
    {},
  );

  const radio =
    "flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-300 px-4 py-3 text-sm has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-50";

  return (
    <form action={formAction} className="space-y-5">
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}

      <Flash error={state.error} success={state.success} />

      <div>
        <label className="label" htmlFor="title">
          Title
        </label>
        <input
          id="title"
          name="title"
          className="input"
          defaultValue={defaults?.title ?? ""}
          maxLength={255}
          placeholder="A letter to my future self"
          required
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="category_id">
            Category (optional)
          </label>
          <select
            id="category_id"
            name="category_id"
            className="input"
            defaultValue={defaults?.category_id ?? ""}
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="unlock_date">
            Opening date (WIB)
          </label>
          <input
            id="unlock_date"
            name="unlock_date"
            type="date"
            className="input"
            defaultValue={defaults?.unlock_date ?? ""}
            required
          />
        </div>
      </div>

      <div>
        <span className="label">Visibility</span>
        <div className="flex flex-wrap gap-3">
          <label className={radio}>
            <input
              type="radio"
              name="is_public"
              value="private"
              defaultChecked={!defaults?.is_public}
              className="accent-neutral-900"
            />
            Private
          </label>
          <label className={radio}>
            <input
              type="radio"
              name="is_public"
              value="public"
              defaultChecked={defaults?.is_public}
              className="accent-neutral-900"
            />
            Public (anonymous)
          </label>
        </div>
      </div>

      <div>
        <span className="label">Letter content</span>
        <RichTextEditor
          name="content"
          label="Letter content"
          initialHtml={defaults?.content ?? ""}
        />
      </div>

      <div>
        <label className="label" htmlFor="attachment">
          Attachment (optional, max 2 MB)
        </label>
        <input
          id="attachment"
          name="attachment"
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
          className="block w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white sm:text-sm"
        />
        <p className="mt-1.5 text-xs text-neutral-500">
          Allowed: jpg, jpeg, png, pdf, doc, docx.
          {defaults?.attachmentName
            ? ` Current file: ${defaults.attachmentName}.`
            : ""}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton
          className="inline-flex items-center justify-center rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
          pendingText={mode === "create" ? "Creating..." : "Saving..."}
        >
          {mode === "create" ? "Create letter" : "Save changes"}
        </SubmitButton>
        <Link
          href="/letters"
          className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
