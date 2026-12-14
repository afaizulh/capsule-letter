import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import { LetterCard } from "@/components/letter-card";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

interface FeedLetter {
  id: number;
  title: string;
  content: string;
  unlock_date: string;
  created_at: string;
  is_public: boolean;
  categories: { name: string } | null;
}

export default async function HomePage() {
  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();

  const [{ data: feedData }, { data: mineData }] = await Promise.all([
    supabase
      .from("letters")
      .select(
        "id,title,content,unlock_date,created_at,is_public,categories(name)",
      )
      .eq("is_public", true)
      .lte("unlock_date", new Date().toISOString())
      .order("unlock_date", { ascending: false })
      .limit(20),
    supabase
      .from("letters")
      .select("id,title,content,unlock_date,created_at,is_public,categories(name)")
      .eq("user_id", current.user.id)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const feed = (feedData ?? []) as unknown as FeedLetter[];
  const mine = (mineData ?? []) as unknown as FeedLetter[];
  const firstName = (current.profile?.name || "there").split(" ")[0];

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
            Dashboard
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            Hi, {firstName}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Write today. Open it when the time is right.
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

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Sparkles size={18} className="text-brand" />
            Public letters
          </h2>
          <span className="text-xs text-neutral-500">
            Latest unlocked letters
          </span>
        </div>

        {feed.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-sm text-neutral-600">
              No public letters have been opened yet. Be the first to share one.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {feed.map((letter) => (
              <LetterCard
                key={letter.id}
                letter={letter}
                href={`/letters/${letter.id}`}
                categoryName={letter.categories?.name ?? null}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight">
            Your recent letters
          </h2>
          <Link
            href="/letters"
            className="text-sm font-semibold text-neutral-600 hover:text-neutral-900"
          >
            View all
          </Link>
        </div>

        {mine.length === 0 ? (
          <div className="card p-8 text-center">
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
            {mine.map((letter) => (
              <LetterCard
                key={letter.id}
                letter={letter}
                href={`/letters/${letter.id}`}
                categoryName={letter.categories?.name ?? null}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
