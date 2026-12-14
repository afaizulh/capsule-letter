import { redirect } from "next/navigation";
import { ShieldCheck, Tags, Trash2, X } from "lucide-react";
import { AddCategoryForm, AddWordForm } from "@/components/admin-forms";
import { ConfirmForm } from "@/components/confirm-form";
import { deleteCategory, deleteWord } from "@/lib/actions/admin";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

interface ForbiddenWord {
  id: number;
  word: string;
}

export default async function AdminPage() {
  const current = await getCurrentUser();
  if (current?.profile?.role !== "admin") redirect("/");

  const supabase = await createClient();
  const [categoryResult, wordResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id,name,slug")
      .order("id", { ascending: false }),
    supabase
      .from("forbidden_words")
      .select("id,word")
      .order("id", { ascending: false }),
  ]);

  const categories = (categoryResult.data ?? []) as Category[];
  const words = (wordResult.data ?? []) as ForbiddenWord[];

  return (
    <div className="space-y-8">
      <header>
        <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-red-700">
          <ShieldCheck size={14} />
          Admin panel
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Admin management
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Manage letter categories and forbidden word filters for comment
          moderation.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Tags size={18} />
            Letter categories
          </h2>

          <div className="mt-4">
            <AddCategoryForm />
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-3 font-semibold">#</th>
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Slug</th>
                  <th className="py-2 text-center font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {categories.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-neutral-500">
                      No categories yet.
                    </td>
                  </tr>
                ) : (
                  categories.map((category, index) => (
                    <tr
                      key={category.id}
                      className="border-b border-neutral-100 last:border-0"
                    >
                      <td className="py-2.5 pr-3 text-neutral-500">
                        {index + 1}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {category.name}
                      </td>
                      <td className="py-2.5 pr-3">
                        <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600">
                          {category.slug}
                        </code>
                      </td>
                      <td className="py-2.5 text-center">
                        <ConfirmForm
                          action={deleteCategory}
                          hidden={{ id: category.id }}
                          confirmMessage="Delete this category?"
                          className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                          label={`Delete category ${category.name}`}
                        >
                          <Trash2 size={15} />
                        </ConfirmForm>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <ShieldCheck size={18} />
            Forbidden words
          </h2>

          <div className="mt-4">
            <AddWordForm />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {words.length === 0 ? (
              <p className="text-sm text-neutral-500">No words yet.</p>
            ) : (
              words.map((word) => (
                <span
                  key={word.id}
                  className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-700"
                >
                  {word.word}
                  <ConfirmForm
                    action={deleteWord}
                    hidden={{ id: word.id }}
                    confirmMessage="Delete this forbidden word?"
                    className="grid h-6 w-6 place-items-center rounded-full text-red-700 transition hover:bg-red-50 hover:text-red-800"
                    label={`Delete forbidden word ${word.word}`}
                  >
                    <X size={14} />
                  </ConfirmForm>
                </span>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
