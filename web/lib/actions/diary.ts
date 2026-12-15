"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { dateToWibIso } from "@/lib/datetime";
import { DIARY_KINDS, DIARY_MOODS } from "@/lib/diary";
import { toPlainText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, DiaryKind, DiaryMood } from "@/lib/types";

const VALID_KINDS = new Set(DIARY_KINDS.map((k) => k.value));
const VALID_MOODS = new Set(DIARY_MOODS.map((m) => m.value));

function readFields(formData: FormData) {
  return {
    entryDate: String(formData.get("entry_date") ?? "").trim(),
    kind: String(formData.get("kind") ?? "diary").trim(),
    title: String(formData.get("title") ?? "").trim(),
    content: String(formData.get("content") ?? "").trim(),
    mood: String(formData.get("mood") ?? "").trim(),
    visibility: String(formData.get("visibility") ?? "private").trim(),
  };
}

function validateFields(fields: ReturnType<typeof readFields>):
  | { error: string }
  | {
      entryDate: string;
      kind: DiaryKind;
      title: string;
      content: string;
      mood: DiaryMood | null;
      isPublic: boolean;
      isAnonymous: boolean;
    } {
  const { entryDate, kind, title, content, mood, visibility } = fields;

  if (!dateToWibIso(entryDate)) {
    return { error: "Choose a valid entry date." };
  }
  if (!VALID_KINDS.has(kind as DiaryKind)) {
    return { error: "Choose a valid entry type." };
  }
  if (title.length > 160) {
    return { error: "Title must not exceed 160 characters." };
  }
  if (!toPlainText(content)) {
    return { error: "Write something before saving your entry." };
  }

  const normalizedMood = mood ? (mood as DiaryMood) : null;
  if (normalizedMood && !VALID_MOODS.has(normalizedMood)) {
    return { error: "Choose a valid mood." };
  }

  const isCurhat = kind === "curhat";
  const validVisibility = ["private", "anonymous", "named"];
  if (isCurhat && !validVisibility.includes(visibility)) {
    return { error: "Choose who can see this curhat." };
  }

  const effectiveVisibility = isCurhat ? visibility : "private";

  return {
    entryDate,
    kind: kind as DiaryKind,
    title,
    content,
    mood: normalizedMood,
    isPublic: effectiveVisibility !== "private",
    isAnonymous: effectiveVisibility !== "named",
  };
}

export async function createDiaryEntry(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const validated = validateFields(readFields(formData));
  if ("error" in validated) return validated;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("diary_entries")
    .insert({
      user_id: current.user.id,
      entry_date: validated.entryDate,
      kind: validated.kind,
      title: validated.title,
      content: validated.content,
      mood: validated.mood,
      is_public: validated.isPublic,
      is_anonymous: validated.isAnonymous,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/diary");
  revalidatePath("/");
  redirect(
    `/diary/${data.id}?success=` + encodeURIComponent("Entry saved."),
  );
}

export async function updateDiaryEntry(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return { error: "Invalid entry request." };
  }

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const validated = validateFields(readFields(formData));
  if ("error" in validated) return validated;

  const supabase = await createClient();
  const { error } = await supabase
    .from("diary_entries")
    .update({
      entry_date: validated.entryDate,
      kind: validated.kind,
      title: validated.title,
      content: validated.content,
      mood: validated.mood,
      is_public: validated.isPublic,
      is_anonymous: validated.isAnonymous,
    })
    .eq("id", id)
    .eq("user_id", current.user.id);

  if (error) return { error: error.message };

  revalidatePath("/diary");
  revalidatePath(`/diary/${id}`);
  revalidatePath("/");
  redirect(
    `/diary/${id}?success=` + encodeURIComponent("Entry updated."),
  );
}

export async function deleteDiaryEntry(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirect("/diary?error=" + encodeURIComponent("Invalid entry request."));
  }

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { error } = await supabase
    .from("diary_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", current.user.id);

  if (error) {
    redirect("/diary?error=" + encodeURIComponent(error.message));
  }

  revalidatePath("/diary");
  revalidatePath("/");
  redirect("/diary?success=" + encodeURIComponent("Entry deleted."));
}
