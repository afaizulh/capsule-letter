import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Flame, NotebookPen, Plus } from "lucide-react";
import { DiaryCard } from "@/components/diary-card";
import { Flash } from "@/components/flash";
import { getCurrentUser } from "@/lib/auth";
import { TZ } from "@/lib/constants";
import { dateFromWib, shiftDate, wibToday } from "@/lib/datetime";
import { createClient } from "@/lib/supabase/server";
import type { DiaryEntry } from "@/lib/types";

const monthFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: TZ,
});

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const { success, error } = await searchParams;

  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("diary_entries")
    .select(
      "id,user_id,entry_date,kind,title,content,mood,is_public,is_anonymous,created_at,updated_at",
    )
    .eq("user_id", current.user.id)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false });

  const entries = (data ?? []) as DiaryEntry[];

  const today = wibToday();
  const dates = new Set(entries.map((entry) => entry.entry_date));
  let cursor = dates.has(today) ? today : shiftDate(today, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }

  const thisMonth = entries.filter((entry) =>
    entry.entry_date.startsWith(today.slice(0, 7)),
  ).length;

  const groups = new Map<string, DiaryEntry[]>();
  for (const entry of entries) {
    const key = entry.entry_date.slice(0, 7);
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }

  const stats = [
    { label: "Total entries", value: entries.length, icon: NotebookPen },
    { label: "Day streak", value: streak, icon: Flame },
    { label: "This month", value: thisMonth, icon: CalendarDays },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
            Diary
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            Your diary book
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Capture the day, vent when you need to, and watch the pages add up.
          </p>
        </div>

        <Link href="/diary/new" className="btn btn-primary">
          <Plus size={18} aria-hidden="true" />
          New entry
        </Link>
      </header>

      <Flash error={error} success={success} />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-4 p-5">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-neutral-100 text-neutral-700">
                <Icon size={20} aria-hidden="true" />
              </span>
              <div>
                <p className="text-2xl font-bold leading-none">{stat.value}</p>
                <p className="mt-1 text-xs text-neutral-500">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {entries.length === 0 ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand/15 text-brand-strong-hover">
            <NotebookPen size={22} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-semibold">Your first page is blank</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Write a diary entry or let out a quick curhat. Only you can read it.
          </p>
          <Link href="/diary/new" className="btn btn-primary mt-4">
            <Plus size={16} aria-hidden="true" />
            Write your first entry
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {[...groups.entries()].map(([key, items]) => (
            <section key={key}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-bold tracking-tight">
                  {monthFormatter.format(dateFromWib(`${key}-01`))}
                </h2>
                <span className="text-xs text-neutral-500">
                  {items.length} {items.length === 1 ? "entry" : "entries"}
                </span>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {items.map((entry) => (
                  <DiaryCard key={entry.id} entry={entry} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
