import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MessagesSquare, PenLine } from "lucide-react";
import { CurhatCard } from "@/components/curhat-card";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { PublicCurhat } from "@/lib/types";

export const metadata: Metadata = {
  title: "Curhat wall",
};

export default async function CurhatPage() {
  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("public_curhat")
    .select(
      "id,entry_date,title,content,mood,is_anonymous,author_name,created_at,updated_at",
    )
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  const entries = (data ?? []) as PublicCurhat[];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
            Curhat
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            The curhat wall
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Public curhat from the community. Anonymous unless the author chose
            to show their name.
          </p>
        </div>

        <Link href="/diary/new" className="btn btn-primary">
          <PenLine size={18} aria-hidden="true" />
          Write a curhat
        </Link>
      </header>

      {entries.length === 0 ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand/15 text-brand-strong-hover">
            <MessagesSquare size={22} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-semibold">The wall is quiet</h2>
          <p className="mt-1 text-sm text-neutral-600">
            No public curhat yet. Be the first to share one.
          </p>
          <Link href="/diary/new" className="btn btn-primary mt-4">
            <PenLine size={16} aria-hidden="true" />
            Write a curhat
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {entries.map((entry) => (
            <CurhatCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
