"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { applyForbiddenWords } from "@/lib/moderation";
import { sendPushToUser } from "@/lib/push";
import { toPlainText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function displayName(profileName: string | undefined, email: string | undefined) {
  return profileName || email?.split("@")[0] || "Someone";
}

export async function toggleCurhatLike(formData: FormData) {
  const entryId = Number(formData.get("entry_id"));
  if (!Number.isInteger(entryId) || entryId <= 0) return;

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  const { data: entry } = await supabase
    .from("public_curhat")
    .select("id,author_name,is_anonymous")
    .eq("id", entryId)
    .maybeSingle();

  if (!entry) return;

  const { data: existing } = await supabase
    .from("curhat_likes")
    .select("id")
    .eq("entry_id", entryId)
    .eq("user_id", current.user.id)
    .maybeSingle();

  if (existing) {
    await supabase.from("curhat_likes").delete().eq("id", existing.id);
  } else {
    await supabase
      .from("curhat_likes")
      .insert({ entry_id: entryId, user_id: current.user.id });
  }

  revalidatePath(`/curhat/${entryId}`);
  revalidatePath("/curhat");
  revalidatePath("/");
}

export async function addCurhatComment(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const entryId = Number(formData.get("entry_id"));
  const parentRaw = String(formData.get("parent_id") ?? "").trim();
  const raw = String(formData.get("comment") ?? "").trim();

  if (!Number.isInteger(entryId) || entryId <= 0) {
    return { error: "Invalid curhat request." };
  }

  let parentId: number | null = null;
  if (parentRaw) {
    const parsed = Number(parentRaw);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return { error: "Invalid reply request." };
    }
    parentId = parsed;
  }

  if (!toPlainText(raw)) {
    return { error: "Comment cannot be empty." };
  }

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  const { data: entry } = await supabase
    .from("public_curhat")
    .select("id,title,is_anonymous")
    .eq("id", entryId)
    .maybeSingle();

  if (!entry) {
    return { error: "Comments are disabled for this curhat." };
  }

  let parentAuthorId: string | null = null;

  if (parentId !== null) {
    const { data: parent } = await supabase
      .from("curhat_comments")
      .select("id, entry_id, user_id")
      .eq("id", parentId)
      .maybeSingle();

    if (!parent || parent.entry_id !== entryId) {
      return { error: "The comment you are replying to was not found." };
    }

    parentAuthorId = parent.user_id;
  }

  const filtered = await applyForbiddenWords(raw);

  const { error } = await supabase.from("curhat_comments").insert({
    entry_id: entryId,
    user_id: current.user.id,
    parent_id: parentId,
    comment: filtered,
  });

  if (error) return { error: error.message };

  const actor = displayName(current.profile?.name, current.user.email);
  const excerpt = toPlainText(filtered).slice(0, 140);
  const link = `/curhat/${entryId}`;

  if (parentAuthorId !== null && parentAuthorId !== current.user.id) {
    await sendPushToUser(parentAuthorId, {
      title: `${actor} replied to your comment`,
      body: excerpt,
      url: link,
      tag: `curhat-comment-${entryId}`,
    });
  }

  // The post author's identity is intentionally hidden by the public view, so
  // push is only sent to a comment author being replied to.
  revalidatePath(`/curhat/${entryId}`);
  revalidatePath("/curhat");
  revalidatePath("/");
  redirect(
    `/curhat/${entryId}?success=` +
      encodeURIComponent(parentId === null ? "Comment posted." : "Reply posted."),
  );
}
