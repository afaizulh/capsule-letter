import Link from "next/link";
import { Trash2 } from "lucide-react";
import { ConfirmForm } from "@/components/confirm-form";
import { deleteDiaryEntry } from "@/lib/actions/diary";
import { TZ } from "@/lib/constants";
import { dateFromWib } from "@/lib/datetime";
import { diaryKindLabel, moodMeta, visibilityLabel } from "@/lib/diary";
import { toPlainText } from "@/lib/sanitize";
import type { DiaryEntry } from "@/lib/types";

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  timeZone: TZ,
});

const weekdayFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone: TZ,
});

export function DiaryCard({ entry }: { entry: DiaryEntry }) {
  const date = dateFromWib(entry.entry_date);
  const mood = moodMeta(entry.mood);
  const preview = toPlainText(entry.content);
  const title =
    entry.title ||
    (entry.kind === "curhat" ? "Untitled curhat" : "Untitled entry");

  return (
    <article className="card p-5">
      <div className="flex items-start gap-4">
        <div className="grid w-14 shrink-0 place-items-center rounded-xl bg-neutral-900 py-2 text-white">
          <span className="text-lg font-bold leading-none">
            {dayFormatter.format(date)}
          </span>
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-300">
            {weekdayFormatter.format(date)}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
              {diaryKindLabel(entry.kind)}
            </span>
            {mood ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${mood.chip}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${mood.dot}`}
                  aria-hidden="true"
                />
                {mood.label}
              </span>
            ) : null}
            {entry.kind === "curhat" && entry.is_public ? (
              <span className="rounded-full border border-brand-strong/30 bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand-strong-hover">
                {visibilityLabel(true, entry.is_anonymous)}
              </span>
            ) : null}
          </div>

          <h3 className="mt-2 truncate text-base font-bold tracking-tight">
            <Link href={`/diary/${entry.id}`} className="hover:underline">
              {title}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-neutral-600">
            {preview}
          </p>

          <div className="mt-3 flex items-center gap-1">
            <Link
              href={`/diary/${entry.id}`}
              className="rounded-lg px-2 py-1 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              View
            </Link>
            <Link
              href={`/diary/${entry.id}/edit`}
              className="rounded-lg px-2 py-1 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              Edit
            </Link>
            <ConfirmForm
              action={deleteDiaryEntry}
              hidden={{ id: entry.id }}
              confirmMessage="Delete this entry permanently?"
              className="rounded-lg p-1.5 text-red-700 transition hover:bg-red-50"
              label={`Delete ${title}`}
            >
              <Trash2 size={15} />
            </ConfirmForm>
          </div>
        </div>
      </div>
    </article>
  );
}
