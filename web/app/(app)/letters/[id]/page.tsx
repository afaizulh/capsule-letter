import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Heart, Lock, Unlock } from "lucide-react";
import { CommentForm } from "@/components/comment-form";
import { Flash } from "@/components/flash";
import { LikeButton } from "@/components/like-button";
import { ReplyForm } from "@/components/reply-form";
import { getCurrentUser } from "@/lib/auth";
import { ATTACHMENT_BUCKET, INLINE_EXTENSIONS } from "@/lib/constants";
import { formatDateTime, isUnlocked } from "@/lib/format";
import { sanitizeRichText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { CommentRow } from "@/lib/types";

interface LetterDetail {
  id: number;
  user_id: string;
  title: string;
  content: string;
  attachment_path: string | null;
  unlock_date: string;
  is_public: boolean;
  created_at: string;
  categories: { name: string } | null;
}

export default async function LetterDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ success?: string }>;
}) {
  const { id } = await params;
  const { success } = await searchParams;

  const letterId = Number(id);
  if (!Number.isInteger(letterId) || letterId <= 0) notFound();

  const current = await getCurrentUser();
  if (!current?.user) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from("letters")
    .select(
      "id,user_id,title,content,attachment_path,unlock_date,is_public,created_at,categories(name)",
    )
    .eq("id", letterId)
    .maybeSingle();

  const letter = data as unknown as LetterDetail | null;
  if (!letter) notFound();

  const unlocked = isUnlocked(letter.unlock_date);
  const isOwner = letter.user_id === current.user.id;
  const canInteract = letter.is_public && unlocked;

  let likeCount = 0;
  let liked = false;
  let comments: CommentRow[] = [];

  if (canInteract) {
    const [likeCountResult, likeResult] = await Promise.all([
      supabase
        .from("letter_likes")
        .select("*", { count: "exact", head: true })
        .eq("letter_id", letterId),
      supabase
        .from("letter_likes")
        .select("id")
        .eq("letter_id", letterId)
        .eq("user_id", current.user.id)
        .maybeSingle(),
    ]);

    likeCount = likeCountResult.count ?? 0;
    liked = Boolean(likeResult.data);

    // parent_id ships with migration 0002. Fall back to a flat query so
    // existing comments still render before the migration is applied.
    const withReplies = await supabase
      .from("comments")
      .select("id,letter_id,user_id,parent_id,comment,created_at,profiles(name)")
      .eq("letter_id", letterId)
      .order("created_at", { ascending: false });

    if (withReplies.error) {
      const flat = await supabase
        .from("comments")
        .select("id,letter_id,user_id,comment,created_at,profiles(name)")
        .eq("letter_id", letterId)
        .order("created_at", { ascending: false });

      comments = (
        (flat.data ?? []) as unknown as Omit<CommentRow, "parent_id">[]
      ).map((comment) => ({ ...comment, parent_id: null }));
    } else {
      comments = (withReplies.data ?? []) as unknown as CommentRow[];
    }
  }

  const topLevelComments = comments.filter((item) => item.parent_id === null);
  const repliesByParent = new Map<number, CommentRow[]>();
  for (const comment of comments) {
    if (comment.parent_id !== null) {
      const list = repliesByParent.get(comment.parent_id) ?? [];
      list.push(comment);
      repliesByParent.set(comment.parent_id, list);
    }
  }

  let attachmentUrl: string | null = null;
  let attachmentName: string | null = null;
  let isImage = false;
  let isPdf = false;

  if (letter.attachment_path && unlocked) {
    attachmentName = letter.attachment_path.split("/").pop() ?? null;
    const extension = (attachmentName?.split(".").pop() ?? "").toLowerCase();
    isImage = ["jpg", "jpeg", "png"].includes(extension);
    isPdf = extension === "pdf";
    const isDoc = !INLINE_EXTENSIONS.includes(extension);

    const { data: signed } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .createSignedUrl(
        letter.attachment_path,
        60 * 60,
        isDoc ? { download: attachmentName ?? true } : undefined,
      );

    attachmentUrl = signed?.signedUrl ?? null;
  }

  const contentHtml = unlocked ? sanitizeRichText(letter.content) : "";
  const backHref = isOwner ? "/letters" : "/";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft size={16} />
        {isOwner ? "Back to my letters" : "Back to home"}
      </Link>

      <Flash success={success} />

      <article className="card p-5 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              {letter.categories?.name || "Uncategorized"}
            </span>
            <h1 className="mt-3 break-words text-2xl font-bold tracking-tight sm:text-3xl">
              {letter.title}
            </h1>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              unlocked
                ? "bg-green-50 text-green-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {unlocked ? <Unlock size={14} /> : <Lock size={14} />}
            {unlocked ? "Unlocked" : "Locked"}
          </span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-neutral-50 p-4">
            <p className="text-xs text-neutral-500">Created</p>
            <p className="mt-1 text-sm font-semibold">
              {formatDateTime(letter.created_at)}
            </p>
          </div>
          <div className="rounded-xl bg-neutral-50 p-4">
            <p className="text-xs text-neutral-500">Opening date</p>
            <p className="mt-1 text-sm font-semibold">
              {formatDateTime(letter.unlock_date)}
            </p>
          </div>
          <div className="rounded-xl bg-neutral-50 p-4">
            <p className="text-xs text-neutral-500">Visibility</p>
            <p className="mt-1 text-sm font-semibold">
              {letter.is_public ? "Public (anonymous)" : "Private"}
            </p>
          </div>
        </div>

        {canInteract ? (
          <div className="mt-6 flex flex-col gap-3 rounded-xl bg-neutral-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold">Enjoyed this letter?</p>
              <p className="text-xs text-neutral-500">
                Show your appreciation with a like.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <LikeButton
                letterId={letter.id}
                liked={liked}
                count={likeCount}
              />
              <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                <Heart size={13} />
                {likeCount === 1 ? "1 like" : `${likeCount} likes`}
              </span>
            </div>
          </div>
        ) : null}

        <div className="mt-8">
          <h2 className="mb-3 text-lg font-bold tracking-tight">Letter content</h2>

          {unlocked ? (
            <div
              className="rich-text break-words rounded-2xl border border-neutral-200 p-5 text-[15px] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          ) : (
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-neutral-500 shadow-sm">
                <Lock size={22} />
              </span>
              <h3 className="mt-3 text-base font-semibold">
                This letter is still locked
              </h3>
              <p className="mt-1 text-sm text-neutral-600">
                You can read its contents after the opening date.
              </p>
            </div>
          )}
        </div>

        {letter.attachment_path ? (
          <div className="mt-8">
            <h2 className="mb-3 text-lg font-bold tracking-tight">Attachment</h2>

            {unlocked && attachmentUrl ? (
              <div className="space-y-3">
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={attachmentUrl}
                    alt={attachmentName ?? "Attachment"}
                    className="h-auto max-h-[520px] max-w-full rounded-xl border border-neutral-200"
                  />
                ) : null}

                {isPdf ? (
                  <iframe
                    src={attachmentUrl}
                    title={attachmentName ?? "Attachment"}
                    className="h-[520px] w-full rounded-xl border border-neutral-200"
                  />
                ) : null}

                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100"
                >
                  <Download size={16} />
                  {isImage || isPdf ? "Open attachment" : "Download attachment"}
                </a>
              </div>
            ) : (
              <p className="inline-flex items-center gap-2 text-sm text-neutral-500">
                <Lock size={15} />
                Attachment is locked until the opening date.
              </p>
            )}
          </div>
        ) : null}
      </article>

      <section className="card p-5 sm:p-8">
        <h2 className="text-lg font-bold tracking-tight">Comments</h2>

        {canInteract ? (
          <>
            <p className="mt-1 text-sm text-neutral-500">
              Be kind. Forbidden words are filtered automatically.
            </p>
            <div className="mt-4">
              <CommentForm letterId={letter.id} />
            </div>

            <div className="mt-6 space-y-4">
              {comments.length === 0 ? (
                <p className="text-sm text-neutral-500">
                  No comments yet. Be the first to comment.
                </p>
              ) : (
                topLevelComments.map((comment) => {
                  const replies = repliesByParent.get(comment.id) ?? [];
                  return (
                    <div
                      key={comment.id}
                      className="rounded-xl bg-neutral-50 p-4"
                    >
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
                        <ReplyForm letterId={letter.id} parentId={comment.id} />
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
          </>
        ) : (
          <p className="mt-2 text-sm text-neutral-500">
            Comments are disabled for locked or private letters.
          </p>
        )}
      </section>
    </div>
  );
}
