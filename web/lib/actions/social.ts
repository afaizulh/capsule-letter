"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { applyForbiddenWords } from "@/lib/moderation";
import { toPlainText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function toggleLike(formData: FormData) {
  const letterId = Number(formData.get("letter_id"));
  if (!Number.isInteger(letterId) || letterId <= 0) return;

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("letter_likes")
    .select("id")
    .eq("letter_id", letterId)
    .eq("user_id", current.user.id)
    .maybeSingle();

  if (existing) {
    await supabase.from("letter_likes").delete().eq("id", existing.id);
  } else {
    await supabase
      .from("letter_likes")
      .insert({ letter_id: letterId, user_id: current.user.id });
  }

  revalidatePath(`/letters/${letterId}`);
}

export async function addComment(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const letterId = Number(formData.get("letter_id"));
  const raw = String(formData.get("comment") ?? "").trim();

  if (!Number.isInteger(letterId) || letterId <= 0) {
    return { error: "Invalid letter request." };
  }
  if (!toPlainText(raw)) {
    return { error: "Comment cannot be empty." };
  }

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  const { data: letter } = await supabase
    .from("letters")
    .select("id, is_public, unlock_date")
    .eq("id", letterId)
    .maybeSingle();

  if (!letter || !letter.is_public || new Date(letter.unlock_date) > new Date()) {
    return { error: "Comments are disabled for this letter." };
  }

  const filtered = await applyForbiddenWords(raw);

  const { error } = await supabase.from("comments").insert({
    letter_id: letterId,
    user_id: current.user.id,
    comment: filtered,
  });

  if (error) return { error: error.message };

  revalidatePath(`/letters/${letterId}`);
  redirect(
    `/letters/${letterId}?success=` + encodeURIComponent("Comment posted."),
  );
}
