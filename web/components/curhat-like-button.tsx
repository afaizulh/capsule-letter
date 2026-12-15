"use client";

import { useFormStatus } from "react-dom";
import { Heart } from "lucide-react";
import { toggleCurhatLike } from "@/lib/actions/curhat";

function LikeSubmit({ liked, count }: { liked: boolean; count: number }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-pressed={liked}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${
        liked
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-neutral-300 bg-white text-neutral-700 hover:border-red-200 hover:text-red-700"
      }`}
    >
      <Heart size={16} aria-hidden="true" className={liked ? "fill-current" : ""} />
      {liked ? "Liked" : "Like"}
      <span className="text-neutral-500" aria-hidden="true">
        ·
      </span>
      {count}
    </button>
  );
}

export function CurhatLikeButton({
  entryId,
  liked,
  count,
}: {
  entryId: number;
  liked: boolean;
  count: number;
}) {
  return (
    <form action={toggleCurhatLike}>
      <input type="hidden" name="entry_id" value={entryId} />
      <LikeSubmit liked={liked} count={count} />
    </form>
  );
}
