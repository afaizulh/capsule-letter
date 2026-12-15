import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DiaryForm } from "@/components/diary-form";
import { updateDiaryEntry } from "@/lib/actions/diary";
import { getCurrentUser } from "@/lib/auth";
import { wibToday } from "@/lib/datetime";
import { createClient } from "@/lib/supabase/server";
import type { DiaryEntry } from "@/lib/types";

export const metadata: Metadata = {
  title: "Edit diary entry",
};

export default async function EditDiaryEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const entryId = Number(id);
  if (!Number.isInteger(entryId) || entryId <= 0) notFound();

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("diary_entries")
    .select(
      "id,user_id,entry_date,kind,title,content,mood,is_public,is_anonymous,created_at,updated_at",
    )
    .eq("id", entryId)
    .eq("user_id", current.user.id)
    .maybeSingle();

  const entry = data as DiaryEntry | null;
  if (!entry) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/diary/${entry.id}`}
        className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to entry
      </Link>

      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
          Diary
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Edit entry</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Update the words, the mood, or who can see it.
        </p>
      </header>

      <div className="card p-5 sm:p-7">
        <DiaryForm
          action={updateDiaryEntry}
          defaultEntryDate={wibToday()}
          mode="edit"
          defaults={{
            id: entry.id,
            entry_date: entry.entry_date,
            kind: entry.kind,
            title: entry.title,
            content: entry.content,
            mood: entry.mood,
            is_public: entry.is_public,
            is_anonymous: entry.is_anonymous,
          }}
        />
      </div>
    </div>
  );
}
