import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { isPushConfigured, sendPushToUser } from "@/lib/push";

export const dynamic = "force-dynamic";

interface LetterRow {
  id: number;
  user_id: string;
  title: string;
}

type Kind = "reminder" | "opened";

interface Summary {
  notified: number;
  pushSent: number;
  pushFailed: number;
  skipped: number;
  failed: number;
}

function sameSecret(token: string, secret: string): boolean {
  const tokenBuffer = Buffer.from(token);
  const secretBuffer = Buffer.from(secret);
  if (tokenBuffer.length !== secretBuffer.length) return false;
  return timingSafeEqual(tokenBuffer, secretBuffer);
}

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ")
    ? header.slice("Bearer ".length)
    : "";

  return token.length > 0 && sameSecret(token, secret);
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function processLetter(
  admin: NonNullable<ReturnType<typeof adminClient>>,
  kind: Kind,
  letter: LetterRow,
): Promise<{
  outcome: "notified" | "skipped" | "failed";
  pushSent?: number;
  pushFailed?: number;
  error?: string;
}> {
  // Claim the letter atomically so duplicate cron invocations cannot create
  // duplicate notifications.
  const flag = kind === "reminder" ? "reminder_sent_at" : "opened_notified_at";
  const claim = await admin
    .from("letters")
    .update({ [flag]: new Date().toISOString() })
    .eq("id", letter.id)
    .is(flag, null)
    .select("id")
    .maybeSingle();

  if (!claim.data) return { outcome: "skipped" };

  const type = kind === "reminder" ? "letter_opening_soon" : "letter_opened";
  const title =
    kind === "reminder"
      ? `"${letter.title}" opens tomorrow`
      : `"${letter.title}" is now open`;
  const body =
    kind === "reminder"
      ? "Its opening date is less than a day away."
      : "The opening date has passed. Read it now.";

  const { error } = await admin.from("notifications").insert({
    user_id: letter.user_id,
    type,
    title,
    body,
    link: `/letters/${letter.id}`,
  });

  if (error) {
    await admin.from("letters").update({ [flag]: null }).eq("id", letter.id);
    return { outcome: "failed", error: error.message };
  }

  const push = await sendPushToUser(letter.user_id, {
    title,
    body,
    url: `/letters/${letter.id}`,
    tag: `letter-${kind}-${letter.id}`,
  });

  return {
    outcome: "notified",
    pushSent: push.sent,
    pushFailed: push.failed,
  };
}

async function handle(request: Request): Promise<Response> {
  const startedAt = Date.now();

  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const admin = adminClient();
  if (!admin) {
    return Response.json(
      {
        error:
          "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 500 },
    );
  }

  const now = new Date();
  const reminderWindow = new Date(now.getTime() + 25 * 60 * 60 * 1000);

  const [reminders, opened] = await Promise.all([
    admin
      .from("letters")
      .select("id,user_id,title")
      .is("reminder_sent_at", null)
      .gt("unlock_date", now.toISOString())
      .lte("unlock_date", reminderWindow.toISOString())
      .order("unlock_date")
      .limit(50),
    admin
      .from("letters")
      .select("id,user_id,title")
      .is("opened_notified_at", null)
      .lte("unlock_date", now.toISOString())
      .order("unlock_date")
      .limit(50),
  ]);

  const queryError = reminders.error ?? opened.error;
  if (queryError) {
    console.error("[cron:letter-notifications] query failed", {
      message: queryError.message,
    });
    return Response.json({ error: queryError.message }, { status: 500 });
  }

  const summary: Record<Kind, Summary> = {
    reminder: { notified: 0, pushSent: 0, pushFailed: 0, skipped: 0, failed: 0 },
    opened: { notified: 0, pushSent: 0, pushFailed: 0, skipped: 0, failed: 0 },
  };

  const jobs: { kind: Kind; letters: LetterRow[] }[] = [
    { kind: "reminder", letters: (reminders.data ?? []) as LetterRow[] },
    { kind: "opened", letters: (opened.data ?? []) as LetterRow[] },
  ];

  const errors: string[] = [];

  for (const job of jobs) {
    for (const letter of job.letters) {
      const result = await processLetter(admin, job.kind, letter);
      summary[job.kind][result.outcome] += 1;
      summary[job.kind].pushSent += result.pushSent ?? 0;
      summary[job.kind].pushFailed += result.pushFailed ?? 0;
      if (result.error) {
        const message = `${job.kind}: ${result.error}`;
        if (!errors.includes(message)) errors.push(message);
      }
    }
  }

  const payload = {
    ok: true,
    pushConfigured: isPushConfigured(),
    reminders: summary.reminder,
    opened: summary.opened,
    errors,
    durationMs: Date.now() - startedAt,
  };

  console.log("[cron:letter-notifications]", JSON.stringify(payload));

  return Response.json(payload);
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
