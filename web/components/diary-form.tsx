"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Flash } from "@/components/flash";
import { RichTextEditor } from "@/components/rich-text-editor";
import { SubmitButton } from "@/components/submit-button";
import { DIARY_KINDS, DIARY_MOODS, CURHAT_VISIBILITY } from "@/lib/diary";
import type {
  ActionResult,
  DiaryKind,
  DiaryMood,
  DiaryVisibility,
} from "@/lib/types";

type FormAction = (
  state: ActionResult,
  formData: FormData,
) => Promise<ActionResult>;

export interface DiaryDefaults {
  id?: number;
  entry_date?: string;
  kind?: DiaryKind;
  title?: string;
  content?: string;
  mood?: DiaryMood | null;
  is_public?: boolean;
  is_anonymous?: boolean;
}

export function DiaryForm({
  action,
  defaults,
  defaultEntryDate,
  mode,
}: {
  action: FormAction;
  defaults?: DiaryDefaults;
  defaultEntryDate: string;
  mode: "create" | "edit";
}) {
  const [state, formAction] = useActionState<ActionResult, FormData>(
    action,
    {},
  );
  const [kind, setKind] = useState<DiaryKind>(defaults?.kind ?? "diary");
  const [visibility, setVisibility] = useState<DiaryVisibility>(
    defaults?.is_public
      ? defaults.is_anonymous === false
        ? "named"
        : "anonymous"
      : "private",
  );

  const option =
    "flex cursor-pointer items-start gap-2 rounded-xl border border-neutral-300 p-3 text-sm transition has-[:checked]:border-brand-strong has-[:checked]:bg-brand/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-strong has-[:focus-visible]:ring-offset-2";

  return (
    <form action={formAction} className="space-y-5">
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}

      <Flash error={state.error} success={state.success} />

      <div>
        <span className="label">What are you writing?</span>
        <div className="grid gap-3 sm:grid-cols-2">
          {DIARY_KINDS.map((item) => (
            <label key={item.value} className={option}>
              <input
                type="radio"
                name="kind"
                value={item.value}
                defaultChecked={kind === item.value}
                onChange={() => {
                  setKind(item.value);
                  if (item.value === "diary") setVisibility("private");
                }}
                className="mt-1 accent-brand-strong"
              />
              <span>
                <span className="block font-semibold">{item.label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-neutral-500">
                  {item.description}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="entry_date">
            Entry date (WIB)
          </label>
          <input
            id="entry_date"
            name="entry_date"
            type="date"
            className="input"
            defaultValue={defaults?.entry_date ?? defaultEntryDate}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="title">
            Title (optional)
          </label>
          <input
            id="title"
            name="title"
            className="input"
            defaultValue={defaults?.title ?? ""}
            maxLength={160}
            placeholder={
              kind === "curhat"
                ? "What is this about?"
                : "Give this day a title"
            }
          />
        </div>
      </div>

      <div>
        <span className="label">How are you feeling? (optional)</span>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 text-sm text-neutral-600 transition has-[:checked]:border-brand-strong has-[:checked]:bg-brand/10 has-[:checked]:text-neutral-900 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-strong has-[:focus-visible]:ring-offset-2">
            <input
              type="radio"
              name="mood"
              value=""
              defaultChecked={!defaults?.mood}
              className="sr-only"
            />
            No mood
          </label>

          {DIARY_MOODS.map((mood) => (
            <label
              key={mood.value}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 text-sm text-neutral-600 transition has-[:checked]:border-brand-strong has-[:checked]:bg-brand/10 has-[:checked]:text-neutral-900 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-strong has-[:focus-visible]:ring-offset-2"
            >
              <input
                type="radio"
                name="mood"
                value={mood.value}
                defaultChecked={defaults?.mood === mood.value}
                className="sr-only"
              />
              <span
                className={`h-2.5 w-2.5 rounded-full ${mood.dot}`}
                aria-hidden="true"
              />
              {mood.label}
            </label>
          ))}
        </div>
      </div>

      {kind === "curhat" ? (
        <div>
          <span className="label">Who can see this curhat?</span>
          <div className="grid gap-3 sm:grid-cols-3">
            {CURHAT_VISIBILITY.map((item) => (
              <label key={item.value} className={option}>
                <input
                  type="radio"
                  name="visibility"
                  value={item.value}
                  checked={visibility === item.value}
                  onChange={() => setVisibility(item.value)}
                  className="mt-1 accent-brand-strong"
                />
                <span>
                  <span className="block font-semibold">{item.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-neutral-500">
                    {item.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <span className="label">
          {kind === "curhat" ? "Let it out" : "Today's entry"}
        </span>
        <RichTextEditor
          name="content"
          label={kind === "curhat" ? "Curhat content" : "Diary content"}
          initialHtml={defaults?.content ?? ""}
          minHeight="min-h-56"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-dark" pendingText="Saving...">
          {mode === "create" ? "Save entry" : "Save changes"}
        </SubmitButton>
        <Link
          href={defaults?.id ? `/diary/${defaults.id}` : "/diary"}
          className="btn btn-secondary"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
