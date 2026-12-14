import Link from "next/link";
import { redirect } from "next/navigation";
import { CornerDownRight, Heart, MessageSquare, Clock, Unlock } from "lucide-react";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/actions/notifications";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Notification, NotificationType } from "@/lib/types";

const ICONS: Record<NotificationType, typeof Heart> = {
  comment: MessageSquare,
  comment_reply: CornerDownRight,
  like: Heart,
  letter_opening_soon: Clock,
  letter_opened: Unlock,
};

export default async function NotificationsPage() {
  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id,user_id,type,title,body,link,read_at,created_at")
    .eq("user_id", current.user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const notifications = (data ?? []) as Notification[];
  const unread = notifications.filter((item) => !item.read_at).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
            Notifications
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Your activity
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Replies, likes, and opening reminders for your letters.
          </p>
        </div>

        {unread > 0 ? (
          <form action={markAllNotificationsRead}>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100"
            >
              Mark all as read
            </button>
          </form>
        ) : null}
      </header>

      {notifications.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-neutral-600">No notifications yet.</p>
          <p className="mt-1 text-xs text-neutral-500">
            You will see replies, likes, and opening reminders here.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {notifications.map((item) => {
            const Icon = ICONS[item.type] ?? MessageSquare;
            const body = (
              <div className="flex items-start gap-3">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                    item.read_at
                      ? "bg-neutral-100 text-neutral-600"
                      : "bg-brand/15 text-brand-strong-hover"
                  }`}
                  aria-hidden="true"
                >
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p
                      className={`text-sm ${
                        item.read_at
                          ? "font-medium text-neutral-700"
                          : "font-semibold text-neutral-900"
                      }`}
                    >
                      {item.title}
                    </p>
                    <span className="shrink-0 text-xs text-neutral-500">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  {item.body ? (
                    <p className="mt-1 line-clamp-2 text-sm text-neutral-600">
                      {item.body}
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {item.link ? (
                      <Link
                        href={item.link}
                        className="text-sm font-semibold text-neutral-900 hover:underline"
                      >
                        View letter
                      </Link>
                    ) : null}
                    {!item.read_at ? (
                      <form action={markNotificationRead}>
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          type="submit"
                          className="rounded-lg px-2 py-1 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                        >
                          Mark as read
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>
              </div>
            );

            return (
              <li
                key={item.id}
                className={`card p-4 sm:p-5 ${
                  item.read_at ? "" : "border-brand-strong/30"
                }`}
              >
                {body}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
