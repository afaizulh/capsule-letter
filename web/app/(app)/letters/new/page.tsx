import { LetterForm } from "@/components/letter-form";
import { createLetter } from "@/lib/actions/letters";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

export default async function NewLetterPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id,name,slug")
    .order("name");

  const categories = (data ?? []) as Category[];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
          New letter
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          Write a letter to your future self
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Choose the day it may be opened. Until then, its contents stay sealed.
        </p>
      </header>

      <div className="card p-5 sm:p-7">
        <LetterForm action={createLetter} categories={categories} mode="create" />
      </div>
    </div>
  );
}
