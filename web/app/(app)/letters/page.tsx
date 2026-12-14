import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, Lock, Plus, Trash2, Unlock } from "lucide-react";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash } from "@/components/flash";
import { LetterCard } from "@/components/letter-card";
import { deleteLetter } from "@/lib/actions/letters";
import { getCurrentUser } from "@/lib/auth";
import { DELETE_WINDOW_DAYS, EDIT_WINDOW_DAYS } from "@/lib/constants";
import { isUnlocked, withinDays } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

interface Row {
  id: number;
  title: string;
  content: string;
  unlock_date: string;
  created_at: string;
  is_public: boolean;
  attachment_path: string | null;
  categories: { name: string } | null;
}

export default async function MyLettersPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const { success, error } = await searchParams;

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("letters")
    .select(
      "id,title,content,unlock_date,created_at,is_public,attachment_path,categories(name)",
    )
    .eq("user_id", current.user.id)
    .order("created_at", { ascending: false });

  const letters = (data ?? []) as unknown as Row[];
  const total = letters.length;
  const unlocked = letters.filter((letter) => isUnlocked(letter.unlock_date)).length;
  const locked = total - unlocked;

  const stats = [
    { label: "Total letters", value: total, icon: FileText },
    { label: "Locked", value: locked, icon: Lock },
    { label: "Unlocked", value: unlocked, icon: Unlock },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
            My letters
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            Your time capsules
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Edit within 3 days, delete within 7 days. Opening dates are fixed.
          </p>
        </div>

        <Link
          href="/letters/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-strong px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-strong-hover"
        >
          <Plus size={18} />
          New letter
        </Link>
      </header>

      <Flash error={error} success={success} />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-4 p-5">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-neutral-100 text-neutral-700">
                <Icon size={20} />
              </span>
              <div>
                <p className="text-2xl font-bold leading-none">{stat.value}</p>
                <p className="mt-1 text-xs text-neutral-500">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {letters.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-neutral-600">
            You have not written any letters yet.
          </p>
          <Link
            href="/letters/new"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            <Plus size={16} />
            Write your first letter
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {letters.map((letter) => {
            const canEdit = withinDays(letter.created_at, EDIT_WINDOW_DAYS);
            const canDelete = withinDays(letter.created_at, DELETE_WINDOW_DAYS);

            return (
              <LetterCard
                key={letter.id}
                letter={letter}
                href={`/letters/${letter.id}`}
                categoryName={letter.categories?.name ?? null}
                footer={
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/letters/${letter.id}`}
                      className="rounded-lg px-2 py-1 font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                    >
                      View
                    </Link>
                    {canEdit ? (
                      <Link
                        href={`/letters/${letter.id}/edit`}
                        className="rounded-lg px-2 py-1 font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        Edit
                      </Link>
                    ) : null}
                    {canDelete ? (
                      <ConfirmForm
                        action={deleteLetter}
                        hidden={{ id: letter.id }}
                        confirmMessage="Delete this letter permanently?"
                        className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                        label={`Delete ${letter.title}`}
                      >
                        <Trash2 size={15} />
                      </ConfirmForm>
                    ) : null}
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
