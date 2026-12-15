import Link from "next/link";
import { Heart, MessageCircle, UserRound } from "lucide-react";
import { diaryKindLabel, moodMeta } from "@/lib/diary";
import { formatDate, initials } from "@/lib/format";
import { toPlainText } from "@/lib/sanitize";
import type { PublicCurhat } from "@/lib/types";

export function CurhatCard({
  entry,
  likeCount,
  commentCount,
}: {
  entry: PublicCurhat;
  likeCount?: number;
  commentCount?: number;
}) {
  const mood = moodMeta(entry.mood);
  const preview = toPlainText(entry.content);
  const author = entry.author_name ?? "Anonymous";

  return (
    <article className="card p-5">
      <header className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 text-xs font-bold text-brand-strong-hover">
          {entry.is_anonymous ? (
            <UserRound size={16} aria-hidden="true" />
          ) : (
            initials(author) || "U"
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{author}</p>
          <p className="text-xs text-neutral-500">
            {formatDate(entry.entry_date)}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            {diaryKindLabel("curhat")}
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
        </div>
      </header>

      <div className="mt-4">
        {entry.title ? (
          <h3 className="truncate text-base font-bold tracking-tight">
            {entry.title}
          </h3>
        ) : null}
        <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-neutral-600">
          {preview}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <Link
          href={`/curhat/${entry.id}`}
          className="text-sm font-semibold text-neutral-900 hover:underline"
        >
          Read more
        </Link>
        {typeof likeCount === "number" || typeof commentCount === "number" ? (
          <span className="inline-flex items-center gap-3 text-xs text-neutral-500">
            {typeof likeCount === "number" ? (
              <span className="inline-flex items-center gap-1">
                <Heart size={13} aria-hidden="true" />
                {likeCount}
              </span>
            ) : null}
            {typeof commentCount === "number" ? (
              <span className="inline-flex items-center gap-1">
                <MessageCircle size={13} aria-hidden="true" />
                {commentCount}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
    </article>
  );
}
