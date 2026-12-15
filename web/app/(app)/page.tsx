import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Flame,
  Mail,
  MessageCircle,
  PenLine,
  Sparkles,
} from "lucide-react";
import { CurhatCard } from "@/components/curhat-card";
import { LetterCard } from "@/components/letter-card";
import { getCurrentUser } from "@/lib/auth";
import { computeStreak } from "@/lib/diary";
import { isUnlocked } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { wibToday } from "@/lib/datetime";
import type { DiaryEntry, PublicCurhat } from "@/lib/types";

export const metadata: Metadata = {
  title: "Home",
};

interface FeedLetter {
  id: number;
  title: string;
  content: string;
  unlock_date: string;
  created_at: string;
  is_public: boolean;
  categories: { name: string } | null;
}

function SectionHeader({
  id,
  icon: Icon,
  title,
  hint,
  viewAllHref,
  viewAllLabel,
}: {
  id: string;
  icon: React.ElementType;
  title: string;
  hint: string;
  viewAllHref?: string;
  viewAllLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2
          id={id}
          className="flex items-center gap-2 text-lg font-bold tracking-tight"
        >
          <Icon size={18} className="shrink-0 text-brand" aria-hidden="true" />
          <span className="truncate">{title}</span>
        </h2>
        <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>
      </div>
      {viewAllHref && viewAllLabel ? (
        <Link
          href={viewAllHref}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-100 hover:underline"
        >
          {viewAllLabel}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

function EmptyState({
  title,
  body,
  actionLabel,
  actionHref,
  compact = false,
}: {
  title: string;
  body: string;
  actionLabel: string;
  actionHref: string;
  compact?: boolean;
}) {
  return (
    <div className={`card text-center ${compact ? "p-5" : "p-6 sm:p-8"}`}>
      <p className="font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-neutral-600">
        {body}
      </p>
      <Link href={actionHref} className="btn btn-dark mt-4">
        <PenLine size={16} aria-hidden="true" />
        {actionLabel}
      </Link>
    </div>
  );
}

function RailLinkList({
  items,
  empty,
}: {
  items: { href: string; title: string; meta: React.ReactNode }[];
  empty: React.ReactNode;
}) {
  if (items.length === 0) return <>{empty}</>;

  return (
    <ul className="divide-y divide-neutral-100">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="flex items-center justify-between gap-3 py-3 transition hover:bg-neutral-50"
          >
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-neutral-900">
              {item.title}
            </span>
            <span className="shrink-0 text-xs text-neutral-500">{item.meta}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function HomePage() {
  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const today = wibToday();

  // Start every request eagerly, then await them together so the home page
  // never waits on a query waterfall (Next.js parallel data fetching).
  const feedPromise = supabase
    .from("letters")
    .select("id,title,content,unlock_date,created_at,is_public,categories(name)")
    .eq("is_public", true)
    .lte("unlock_date", new Date().toISOString())
    .order("unlock_date", { ascending: false })
    .limit(6);
  const minePromise = supabase
    .from("letters")
    .select("id,title,content,unlock_date,created_at,is_public,categories(name)")
    .eq("user_id", current.user.id)
    .order("created_at", { ascending: false })
    .limit(3);
  const diaryPromise = supabase
    .from("diary_entries")
    .select(
      "id,user_id,entry_date,kind,title,content,mood,is_public,is_anonymous,created_at,updated_at",
    )
    .eq("user_id", current.user.id)
    .order("created_at", { ascending: false })
    .limit(3);
  const diaryDatesPromise = supabase
    .from("diary_entries")
    .select("entry_date")
    .eq("user_id", current.user.id)
    .order("entry_date", { ascending: false })
    .limit(400);
  const curhatPromise = supabase
    .from("public_curhat")
    .select(
      "id,entry_date,title,content,mood,is_anonymous,author_name,created_at,updated_at",
    )
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(4);
  const curhatLikesPromise = supabase
    .from("curhat_likes")
    .select("entry_id");
  const curhatCommentsPromise = supabase
    .from("curhat_comments")
    .select("entry_id");

  const [
    feedResult,
    mineResult,
    diaryResult,
    diaryDatesResult,
    curhatResult,
    curhatLikesResult,
    curhatCommentsResult,
  ] = await Promise.all([
    feedPromise,
    minePromise,
    diaryPromise,
    diaryDatesPromise,
    curhatPromise,
    curhatLikesPromise,
    curhatCommentsPromise,
  ]);

  const feed = (feedResult.data ?? []) as unknown as FeedLetter[];
  const mine = (mineResult.data ?? []) as unknown as FeedLetter[];
  const recentDiary = (diaryResult.data ?? []) as DiaryEntry[];
  const curhatWall = (curhatResult.data ?? []) as PublicCurhat[];
  const diaryDates = (
    (diaryDatesResult.data ?? []) as { entry_date: string }[]
  ).map((row) => row.entry_date);

  // Like/comment tallies for the public feed, so community activity is visible
  // at a glance. Both are read through the same RLS the detail page uses.
  const likeTotals = new Map<number, number>();
  const commentTotals = new Map<number, number>();
  if (feed.length > 0) {
    const ids = feed.map((letter) => letter.id);
    const [likes, comments] = await Promise.all([
      supabase.from("letter_likes").select("letter_id").in("letter_id", ids),
      supabase.from("comments").select("letter_id").in("letter_id", ids),
    ]);
    for (const row of likes.data ?? []) {
      likeTotals.set(row.letter_id, (likeTotals.get(row.letter_id) ?? 0) + 1);
    }
    for (const row of comments.data ?? []) {
      commentTotals.set(row.letter_id, (commentTotals.get(row.letter_id) ?? 0) + 1);
    }
  }

  const curhatLikeTotals = new Map<number, number>();
  const curhatCommentTotals = new Map<number, number>();
  for (const row of curhatLikesResult.data ?? []) {
    curhatLikeTotals.set(row.entry_id, (curhatLikeTotals.get(row.entry_id) ?? 0) + 1);
  }
  for (const row of curhatCommentsResult.data ?? []) {
    curhatCommentTotals.set(
      row.entry_id,
      (curhatCommentTotals.get(row.entry_id) ?? 0) + 1,
    );
  }

  const firstName = (current.profile?.name || "there").split(" ")[0];
  const streak = computeStreak(diaryDates, today);
  const wroteToday = diaryDates.includes(today);
  const nextOpening = mine
    .map((letter) => letter.unlock_date)
    .filter((date) => !isUnlocked(date))
    .sort()[0];

  return (
    <div className="space-y-12">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
          Dashboard
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Hi, {firstName}</h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-neutral-600">
          What the community is sharing, plus your own capsules and diary in one
          place.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href="/letters/new" className="btn btn-primary">
            <Mail size={16} aria-hidden="true" />
            New letter
          </Link>
          <Link href="/diary/new" className="btn btn-secondary">
            <BookOpen size={16} aria-hidden="true" />
            New diary entry
          </Link>
          <Link href="/curhat" className="btn btn-secondary">
            <MessageCircle size={16} aria-hidden="true" />
            Curhat wall
          </Link>
        </div>

        <dl
          className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm"
          aria-label="Your activity"
        >
          <div className="flex items-center gap-1.5">
            <Flame size={15} className="shrink-0 text-brand-strong" aria-hidden="true" />
            <dt className="text-neutral-500">Diary streak</dt>
            <dd className="font-semibold tabular-nums">
              {streak} {streak === 1 ? "day" : "days"}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarClock
              size={15}
              className="shrink-0 text-brand-strong"
              aria-hidden="true"
            />
            <dt className="text-neutral-500">Today</dt>
            <dd className="font-semibold">
              {wroteToday ? "Entry written" : "No entry yet"}
            </dd>
          </div>
        </dl>
      </header>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="home-public-letters">
            <SectionHeader
              id="home-public-letters"
              icon={Sparkles}
              title="Public letters"
              hint="Opened letters from the community — read, like, and comment"
            />
            {feed.length === 0 ? (
              <EmptyState
                title="Nothing opened yet"
                body="No public letters have been unlocked yet. Yours could be the first one the community opens."
                actionLabel="Write a letter"
                actionHref="/letters/new"
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {feed.map((letter) => (
                  <LetterCard
                    key={letter.id}
                    letter={letter}
                    href={`/letters/${letter.id}`}
                    categoryName={letter.categories?.name ?? null}
                    likeCount={likeTotals.get(letter.id) ?? 0}
                    commentCount={commentTotals.get(letter.id) ?? 0}
                  />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="home-curhat-wall">
            <SectionHeader
              id="home-curhat-wall"
              icon={MessageCircle}
              title="Curhat wall"
              hint="Public curhat from the community — visible to everyone"
              viewAllHref="/curhat"
              viewAllLabel="View curhat wall"
            />
            {curhatWall.length === 0 ? (
              <EmptyState
                title="The wall is quiet"
                body="No public curhat yet. Share what is on your mind, anonymously if you prefer."
                actionLabel="Write a curhat"
                actionHref="/diary/new"
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {curhatWall.map((entry) => (
                  <CurhatCard
                    key={entry.id}
                    entry={entry}
                    likeCount={curhatLikeTotals.get(entry.id) ?? 0}
                    commentCount={curhatCommentTotals.get(entry.id) ?? 0}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-8" aria-label="Your space">
          <section aria-labelledby="home-recent-letters">
            <SectionHeader
              id="home-recent-letters"
              icon={Mail}
              title="Your recent letters"
              hint="Only you can see these"
              viewAllHref="/letters"
              viewAllLabel="View all"
            />
            <div className="card px-4">
              <RailLinkList
                items={mine.map((letter) => ({
                  href: `/letters/${letter.id}`,
                  title: letter.title,
                  meta: isUnlocked(letter.unlock_date) ? "Unlocked" : "Locked",
                }))}
                empty={
                  <EmptyState
                    compact
                    title="No letters yet"
                    body="Write a letter to your future self and lock it until the day you choose."
                    actionLabel="Write your first letter"
                    actionHref="/letters/new"
                  />
                }
              />
            </div>
            {nextOpening ? (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-neutral-500">
                <CalendarClock size={13} aria-hidden="true" />
                Next opening:{" "}
                {new Intl.DateTimeFormat("en-GB", {
                  dateStyle: "medium",
                  timeZone: "Asia/Jakarta",
                }).format(new Date(nextOpening))}
              </p>
            ) : null}
          </section>

          <section aria-labelledby="home-recent-diary">
            <SectionHeader
              id="home-recent-diary"
              icon={BookOpen}
              title="Recent diary"
              hint="Only you can see these"
              viewAllHref="/diary"
              viewAllLabel="View diary"
            />
            <div className="card px-4">
              <RailLinkList
                items={recentDiary.map((entry) => ({
                  href: `/diary/${entry.id}`,
                  title:
                    entry.title ||
                    (entry.kind === "curhat" ? "Untitled curhat" : "Untitled entry"),
                  meta: entry.entry_date,
                }))}
                empty={
                  <EmptyState
                    compact
                    title="Your diary is still blank"
                    body="Capture how today felt, or let out a quick curhat."
                    actionLabel="Write your first entry"
                    actionHref="/diary/new"
                  />
                }
              />
            </div>
          </section>

          <div className="card p-5">
            <p className="text-sm font-semibold">Next step</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-600">
              {wroteToday
                ? "Today\u2019s entry is done. Browse the wall or reply to a letter."
                : "Write today\u2019s diary entry to keep your streak going."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {!wroteToday ? (
                <Link href="/diary/new" className="btn btn-dark">
                  <PenLine size={16} aria-hidden="true" />
                  Write today\u2019s entry
                </Link>
              ) : null}
              <Link href="/curhat" className="btn btn-secondary">
                <MessageCircle size={16} aria-hidden="true" />
                Browse curhat wall
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
