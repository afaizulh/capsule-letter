"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function adminClient() {
  const current = await getCurrentUser();
  if (current?.profile?.role !== "admin") return null;
  return createClient();
}

export async function addCategory(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await adminClient();
  if (!supabase) return { error: "Access denied." };

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Category name is required." };

  const slug = slugify(name) || `category-${Date.now()}`;

  const { error } = await supabase.from("categories").insert({ name, slug });
  if (error) {
    return { error: "Failed to add category (it might already exist)." };
  }

  revalidatePath("/admin");
  return { success: "Category added successfully." };
}

export async function deleteCategory(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) return;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  await supabase.from("categories").delete().eq("id", id);
  revalidatePath("/admin");
}

export async function addWord(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await adminClient();
  if (!supabase) return { error: "Access denied." };

  const word = String(formData.get("word") ?? "").trim().toLowerCase();
  if (!word) return { error: "Word is required." };

  const { error } = await supabase.from("forbidden_words").insert({ word });
  if (error) return { error: "The word is already in the list." };

  revalidatePath("/admin");
  return { success: "Forbidden word added successfully." };
}

export async function deleteWord(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) return;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;

  await supabase.from("forbidden_words").delete().eq("id", id);
  revalidatePath("/admin");
}
