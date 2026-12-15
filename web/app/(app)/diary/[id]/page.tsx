import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Globe, Pencil, Trash2 } from "lucide-react";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash } from "@/components/flash";
import { deleteDiaryEntry } from "@/lib/actions/diary";
import { getCurrentUser } from "@/lib/auth";
import { TZ } from "@/lib/constants";
import { dateFromWib } from "@/lib/datetime";
import { diaryKindLabel, moodMeta, visibilityLabel } from "@/lib/diary";
import { formatDateTime } from "@/lib/format";
import { sanitizeRichText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { DiaryEntry } from "@/lib/types";

const fullDateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeZone: TZ,
});

export default async function DiaryEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ success?: string }>;
}) {
  const { id } = await params;
  const { success } = await searchParams;

  const entryId = Number(id);
  if (!Number.isInteger(entryId) || entryId <= 0) notFound();

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("diary_entries")
    .select(
      "id,user_id,entry_date,kind,title,content,mood,is_public,is_anonymous,created_at,updated_at",
    )
    .eq("id", entryId)
    .eq("user_id", current.user.id)
    .maybeSingle();

  const entry = data as DiaryEntry | null;
  if (!entry) notFound();

  const mood = moodMeta(entry.mood);
  const title =
    entry.title ||
    (entry.kind === "curhat" ? "Untitled curhat" : "Untitled entry");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/diary"
        className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to diary
      </Link>

      <Flash success={success} />

      <article className="card p-5 sm:p-8">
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
            <Link
              href={`/curhat/${entry.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-strong/30 bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand-strong-hover transition hover:bg-brand/20"
            >
              <Globe size={12} aria-hidden="true" />
              {visibilityLabel(true, entry.is_anonymous)} - View public
            </Link>
          ) : null}
        </div>

        <h1 className="mt-3 break-words text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-neutral-500">
          <CalendarDays size={15} aria-hidden="true" />
          {fullDateFormatter.format(dateFromWib(entry.entry_date))}
        </p>

        <div
          className="rich-text mt-6 break-words text-[15px] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: sanitizeRichText(entry.content) }}
        />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
          <div className="text-xs text-neutral-500">
            <p>Written {formatDateTime(entry.created_at)}</p>
            {entry.updated_at !== entry.created_at ? (
              <p>Updated {formatDateTime(entry.updated_at)}</p>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Link href={`/diary/${entry.id}/edit`} className="btn btn-secondary">
              <Pencil size={16} aria-hidden="true" />
              Edit
            </Link>
            <ConfirmForm
              action={deleteDiaryEntry}
              hidden={{ id: entry.id }}
              confirmMessage="Delete this entry permanently?"
              className="btn btn-danger"
              label={`Delete ${title}`}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </ConfirmForm>
          </div>
        </div>
      </article>
    </div>
  );
}
