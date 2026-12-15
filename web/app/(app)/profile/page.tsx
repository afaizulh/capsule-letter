import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Mail, Settings, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, initials } from "@/lib/format";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const name =
    current.profile?.name || current.user.email?.split("@")[0] || "User";
  const role = current.profile?.role ?? "user";
  const joinedAt = current.profile?.created_at ?? current.user.created_at;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
          Profile
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Your profile
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          The details tied to your capsule letters.
        </p>
      </header>

      <section className="card p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand/15 text-lg font-bold text-brand-strong-hover">
            {initials(name) || "U"}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold tracking-tight">
              {name}
            </h2>
            <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
              <ShieldCheck size={13} aria-hidden="true" />
              {role}
            </span>
          </div>
        </div>

        <dl className="mt-6 space-y-3">
          <div className="flex items-center gap-3 rounded-xl bg-neutral-50 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-neutral-500 shadow-sm">
              <Mail size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <dt className="text-xs text-neutral-500">Email</dt>
              <dd className="truncate text-sm font-semibold">
                {current.user.email}
              </dd>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-neutral-50 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-neutral-500 shadow-sm">
              <CalendarDays size={16} aria-hidden="true" />
            </span>
            <div>
              <dt className="text-xs text-neutral-500">Member since</dt>
              <dd className="text-sm font-semibold">
                {joinedAt ? formatDate(joinedAt) : "Recently joined"}
              </dd>
            </div>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/settings" className="btn btn-dark">
            <Settings size={16} aria-hidden="true" />
            Account settings
          </Link>
          <Link href="/letters" className="btn btn-secondary">
            My letters
          </Link>
        </div>
      </section>
    </div>
  );
}
