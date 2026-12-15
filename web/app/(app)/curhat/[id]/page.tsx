import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { TZ } from "@/lib/constants";
import { dateFromWib } from "@/lib/datetime";
import { moodMeta } from "@/lib/diary";
import { formatDateTime, initials } from "@/lib/format";
import { sanitizeRichText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { PublicCurhat } from "@/lib/types";

const fullDateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeZone: TZ,
});

export default async function PublicCurhatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const entryId = Number(id);
  if (!Number.isInteger(entryId) || entryId <= 0) notFound();

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("public_curhat")
    .select(
      "id,entry_date,title,content,mood,is_anonymous,author_name,created_at,updated_at",
    )
    .eq("id", entryId)
    .maybeSingle();

  const entry = data as PublicCurhat | null;
  if (!entry) notFound();

  const mood = moodMeta(entry.mood);
  const author = entry.author_name ?? "Anonymous";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/curhat"
        className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to curhat wall
      </Link>

      <article className="card p-5 sm:p-8">
        <header className="flex flex-wrap items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand/15 text-sm font-bold text-brand-strong-hover">
            {entry.is_anonymous ? (
              <UserRound size={18} aria-hidden="true" />
            ) : (
              initials(author) || "U"
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{author}</p>
            <p className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
              <CalendarDays size={13} aria-hidden="true" />
              {fullDateFormatter.format(dateFromWib(entry.entry_date))}
            </p>
          </div>
          {mood ? (
            <span
              className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${mood.chip}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${mood.dot}`}
                aria-hidden="true"
              />
              {mood.label}
            </span>
          ) : null}
        </header>

        {entry.title ? (
          <h1 className="mt-5 break-words text-2xl font-bold tracking-tight sm:text-3xl">
            {entry.title}
          </h1>
        ) : null}

        <div
          className="rich-text mt-4 break-words text-[15px] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: sanitizeRichText(entry.content) }}
        />

        <p className="mt-8 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
          Posted {formatDateTime(entry.created_at)}
        </p>
      </article>
    </div>
  );
}
