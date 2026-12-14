"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  ATTACHMENT_BUCKET,
  DELETE_WINDOW_DAYS,
  EDIT_WINDOW_DAYS,
} from "@/lib/constants";
import { dateToWibIso } from "@/lib/datetime";
import { withinDays } from "@/lib/format";
import { toPlainText } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { fileExtension, validateAttachment } from "@/lib/upload";
import type { SupabaseClient } from "@supabase/supabase-js";

function readFields(formData: FormData) {
  const categoryRaw = String(formData.get("category_id") ?? "").trim();
  return {
    title: String(formData.get("title") ?? "").trim(),
    content: String(formData.get("content") ?? "").trim(),
    unlockDateRaw: String(formData.get("unlock_date") ?? "").trim(),
    categoryId: categoryRaw ? Number(categoryRaw) : null,
    isPublic: String(formData.get("is_public") ?? "private") === "public",
  };
}

function validateFields(fields: ReturnType<typeof readFields>):
  | { error: string }
  | { title: string; content: string; unlockDate: string; categoryId: number | null; isPublic: boolean } {
  const { title, content, unlockDateRaw, categoryId, isPublic } = fields;

  if (!title) return { error: "Title is required." };
  if (title.length > 255) {
    return { error: "Title must not exceed 255 characters." };
  }
  if (!toPlainText(content)) return { error: "Letter content is required." };

  const unlockDate = dateToWibIso(unlockDateRaw);
  if (!unlockDate) return { error: "Please select a valid opening date." };

  if (
    categoryId !== null &&
    (!Number.isInteger(categoryId) || categoryId <= 0)
  ) {
    return { error: "Invalid category." };
  }

  return { title, content, unlockDate, categoryId, isPublic };
}

async function uploadAttachment(
  supabase: SupabaseClient,
  userId: string,
  file: File,
): Promise<{ path: string } | { error: string }> {
  const invalid = await validateAttachment(file);
  if (invalid) return { error: invalid };

  const path = `${userId}/${crypto.randomUUID()}.${fileExtension(file.name)}`;

  const { error } = await supabase.storage
    .from(ATTACHMENT_BUCKET)
    .upload(path, file, {
      contentType: file.type || undefined,
      upsert: false,
    });

  if (error) return { error: error.message };
  return { path };
}

export async function createLetter(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const validated = validateFields(readFields(formData));
  if ("error" in validated) return validated;

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  let attachmentPath: string | null = null;
  const file = formData.get("attachment");
  if (file instanceof File && file.size > 0) {
    const uploaded = await uploadAttachment(supabase, current.user.id, file);
    if ("error" in uploaded) return uploaded;
    attachmentPath = uploaded.path;
  }

  const { error } = await supabase.from("letters").insert({
    user_id: current.user.id,
    category_id: validated.categoryId,
    title: validated.title,
    content: validated.content,
    attachment_path: attachmentPath,
    unlock_date: validated.unlockDate,
    is_public: validated.isPublic,
  });

  if (error) {
    if (attachmentPath) {
      await supabase.storage.from(ATTACHMENT_BUCKET).remove([attachmentPath]);
    }
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/letters");
  redirect("/letters?success=" + encodeURIComponent("Letter created successfully."));
}

export async function updateLetter(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return { error: "Invalid letter request." };
  }

  const validated = validateFields(readFields(formData));
  if ("error" in validated) return validated;

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  const { data: letter, error: fetchError } = await supabase
    .from("letters")
    .select("id, user_id, attachment_path, created_at")
    .eq("id", id)
    .eq("user_id", current.user.id)
    .maybeSingle();

  if (fetchError) return { error: fetchError.message };
  if (!letter) {
    return {
      error: "Letter not found or you do not have permission to update it.",
    };
  }
  if (!withinDays(letter.created_at, EDIT_WINDOW_DAYS)) {
    return { error: "The editing period has expired. This letter can no longer be updated." };
  }

  let attachmentPath: string | null = letter.attachment_path;
  let uploadedPath: string | null = null;

  const file = formData.get("attachment");
  if (file instanceof File && file.size > 0) {
    const uploaded = await uploadAttachment(supabase, current.user.id, file);
    if ("error" in uploaded) return uploaded;
    uploadedPath = uploaded.path;
    attachmentPath = uploadedPath;
  }

  const { error } = await supabase
    .from("letters")
    .update({
      category_id: validated.categoryId,
      title: validated.title,
      content: validated.content,
      attachment_path: attachmentPath,
      unlock_date: validated.unlockDate,
      is_public: validated.isPublic,
    })
    .eq("id", id)
    .eq("user_id", current.user.id);

  if (error) {
    if (uploadedPath) {
      await supabase.storage.from(ATTACHMENT_BUCKET).remove([uploadedPath]);
    }
    return { error: error.message };
  }

  if (uploadedPath && letter.attachment_path && letter.attachment_path !== uploadedPath) {
    await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .remove([letter.attachment_path]);
  }

  revalidatePath("/");
  revalidatePath("/letters");
  revalidatePath(`/letters/${id}`);
  redirect("/letters?success=" + encodeURIComponent("Letter updated successfully."));
}

export async function deleteLetter(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirect("/letters?error=" + encodeURIComponent("Invalid letter request."));
  }

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  const { data: letter } = await supabase
    .from("letters")
    .select("id, user_id, attachment_path, created_at")
    .eq("id", id)
    .eq("user_id", current.user.id)
    .maybeSingle();

  if (!letter) {
    redirect("/letters?error=" + encodeURIComponent("Letter not found."));
  }
  if (!withinDays(letter.created_at, DELETE_WINDOW_DAYS)) {
    redirect(
      "/letters?error=" +
        encodeURIComponent(
          "The deletion period has expired. This letter can no longer be deleted.",
        ),
    );
  }

  const { error } = await supabase
    .from("letters")
    .delete()
    .eq("id", id)
    .eq("user_id", current.user.id);

  if (error) {
    redirect("/letters?error=" + encodeURIComponent(error.message));
  }

  if (letter.attachment_path) {
    await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .remove([letter.attachment_path]);
  }

  revalidatePath("/");
  revalidatePath("/letters");
  redirect("/letters?success=" + encodeURIComponent("Letter deleted successfully."));
}
