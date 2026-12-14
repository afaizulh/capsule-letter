import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LetterForm } from "@/components/letter-form";
import { updateLetter } from "@/lib/actions/letters";
import { getCurrentUser } from "@/lib/auth";
import { EDIT_WINDOW_DAYS } from "@/lib/constants";
import { isoToDateInput } from "@/lib/datetime";
import { withinDays } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

interface EditableLetter {
  id: number;
  title: string;
  content: string;
  category_id: number | null;
  unlock_date: string;
  is_public: boolean;
  attachment_path: string | null;
  created_at: string;
}

export default async function EditLetterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const letterId = Number(id);
  if (!Number.isInteger(letterId) || letterId <= 0) notFound();

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("letters")
    .select(
      "id,title,content,category_id,unlock_date,is_public,attachment_path,created_at",
    )
    .eq("id", letterId)
    .eq("user_id", current.user.id)
    .maybeSingle();

  const letter = data as unknown as EditableLetter | null;
  if (!letter) notFound();

  if (!withinDays(letter.created_at, EDIT_WINDOW_DAYS)) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card p-8 text-center">
          <h1 className="text-xl font-bold tracking-tight">
            Editing period has expired
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Letters can only be edited within {EDIT_WINDOW_DAYS} days of
            creation.
          </p>
          <Link
            href="/letters"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Back to my letters
          </Link>
        </div>
      </div>
    );
  }

  const { data: categoryData } = await supabase
    .from("categories")
    .select("id,name,slug")
    .order("name");

  const categories = (categoryData ?? []) as Category[];
  const attachmentName = letter.attachment_path?.split("/").pop() ?? null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
          Edit letter
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          Update your time capsule
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          The 3-day editing window does not reset when you save changes.
        </p>
      </header>

      <div className="card p-5 sm:p-7">
        <LetterForm
          action={updateLetter}
          categories={categories}
          mode="edit"
          defaults={{
            id: letter.id,
            title: letter.title,
            content: letter.content,
            category_id: letter.category_id,
            unlock_date: isoToDateInput(letter.unlock_date),
            is_public: letter.is_public,
            attachmentName,
          }}
        />
      </div>
    </div>
  );
}
