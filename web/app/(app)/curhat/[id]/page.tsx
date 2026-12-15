import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, UserRound } from "lucide-react";
import { Flash } from "@/components/flash";
import { CurhatCommentForm } from "@/components/curhat-comment-form";
import { CurhatLikeButton } from "@/components/curhat-like-button";
import { CurhatReplyForm } from "@/components/curhat-reply-form";
import { getCurrentUser } from "@/lib/auth";
import { TZ } from "@/lib/constants";
import { dateFromWib } from "@/lib/datetime";
import { moodMeta } from "@/lib/diary";
import { formatDateTime, initials } from "@/lib/format";
import { sanitizeRichText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { CurhatCommentRow, PublicCurhat } from "@/lib/types";

const fullDateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeZone: TZ,
});

export default async function PublicCurhatPage({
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

  const [likeCountResult, likeResult, commentsResult] = await Promise.all([
    supabase
      .from("curhat_likes")
      .select("*", { count: "exact", head: true })
      .eq("entry_id", entryId),
    supabase
      .from("curhat_likes")
      .select("id")
      .eq("entry_id", entryId)
      .eq("user_id", current.user.id)
      .maybeSingle(),
    supabase
      .from("curhat_comments")
      .select("id,entry_id,user_id,parent_id,comment,created_at,profiles(name)")
      .eq("entry_id", entryId)
      .order("created_at", { ascending: false }),
  ]);

  const likeCount = likeCountResult.count ?? 0;
  const liked = Boolean(likeResult.data);
  const comments = (commentsResult.data ?? []) as unknown as CurhatCommentRow[];

  const topLevelComments = comments.filter((item) => item.parent_id === null);
  const repliesByParent = new Map<number, CurhatCommentRow[]>();
  for (const comment of comments) {
    if (comment.parent_id !== null) {
      const list = repliesByParent.get(comment.parent_id) ?? [];
      list.push(comment);
      repliesByParent.set(comment.parent_id, list);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/curhat"
        className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to curhat wall
      </Link>

      <Flash success={success} />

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

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-4">
          <CurhatLikeButton entryId={entry.id} liked={liked} count={likeCount} />
          <span className="text-xs text-neutral-500">
            {likeCount === 1 ? "1 like" : `${likeCount} likes`}
          </span>
          <span className="ml-auto text-xs text-neutral-500">
            Posted {formatDateTime(entry.created_at)}
          </span>
        </div>
      </article>

      <section className="card p-5 sm:p-8">
        <h2 className="text-lg font-bold tracking-tight">Comments</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Be kind. Forbidden words are filtered automatically.
        </p>
        <div className="mt-4">
          <CurhatCommentForm entryId={entry.id} />
        </div>

        <div className="mt-6 space-y-4">
          {comments.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No comments yet. Be the first to respond.
            </p>
          ) : (
            topLevelComments.map((comment) => {
              const replies = repliesByParent.get(comment.id) ?? [];
              return (
                <div key={comment.id} className="rounded-xl bg-neutral-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">
                      {comment.profiles?.name || "Anonymous"}
                    </p>
                    <span className="text-xs text-neutral-500">
                      {formatDateTime(comment.created_at)}
                    </span>
                  </div>
                  <div
                    className="rich-text mt-1 break-words text-sm text-neutral-700"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeRichText(comment.comment),
                    }}
                  />
                  <div className="mt-2">
                    <CurhatReplyForm entryId={entry.id} parentId={comment.id} />
                  </div>

                  {replies.length > 0 ? (
                    <div className="mt-3 space-y-3 border-l-2 border-neutral-200 pl-3">
                      {replies.map((reply) => (
                        <div key={reply.id}>
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-semibold">
                              {reply.profiles?.name || "Anonymous"}
                            </p>
                            <span className="text-xs text-neutral-500">
                              {formatDateTime(reply.created_at)}
                            </span>
                          </div>
                          <div
                            className="rich-text mt-1 break-words text-sm text-neutral-700"
                            dangerouslySetInnerHTML={{
                              __html: sanitizeRichText(reply.comment),
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
