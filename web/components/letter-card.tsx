import Link from "next/link";
import { Heart, Lock, MessageCircle, Unlock } from "lucide-react";
import { formatDate, isUnlocked } from "@/lib/format";
import { toPlainText } from "@/lib/sanitize";

export function LetterCard({
  letter,
  href,
  categoryName,
  likeCount,
  commentCount,
  footer,
}: {
  letter: {
    id: number;
    title: string;
    content: string;
    unlock_date: string;
    created_at: string;
    is_public: boolean;
  };
  href: string;
  categoryName?: string | null;
  likeCount?: number;
  commentCount?: number;
  footer?: React.ReactNode;
}) {
  const unlocked = isUnlocked(letter.unlock_date);
  const excerpt = unlocked ? toPlainText(letter.content) : "";

  return (
    <article className="card flex h-full flex-col p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
          {categoryName || "Uncategorized"}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            unlocked
              ? "bg-green-50 text-green-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          {unlocked ? <Unlock size={12} /> : <Lock size={12} />}
          {unlocked ? "Unlocked" : "Locked"}
        </span>
      </div>

      <h3 className="line-clamp-2 text-lg font-bold tracking-tight">
        <Link href={href} className="hover:underline">
          {letter.title}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-3 text-sm text-neutral-600">
        {unlocked
          ? excerpt || "This letter is empty."
          : "This letter is still locked. Its contents will appear after the opening date."}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
        <span>
          {unlocked
            ? `Opened ${formatDate(letter.unlock_date)}`
            : `Opens ${formatDate(letter.unlock_date)}`}
        </span>
        <div className="flex items-center gap-3">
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
          {footer}
        </div>
      </div>
    </article>
  );
}
