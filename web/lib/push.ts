import { createClient } from "@supabase/supabase-js";
import { sendNotification, setVapidDetails } from "web-push";

export interface PushMessage {
  title: string;
  body?: string;
  url?: string;
  tag?: string;
}

interface SubscriptionRow {
  id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY,
  );
}

let configured = false;

function configure(): boolean {
  if (configured) return true;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return false;

  setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:noreply@capsuleletter.app",
    publicKey,
    privateKey,
  );
  configured = true;
  return true;
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * Sends a notification to every push subscription a user has registered.
 * Subscriptions the push service reports as gone are removed.
 */
export async function sendPushToUser(
  userId: string,
  message: PushMessage,
): Promise<{ sent: number; failed: number }> {
  if (!configure()) return { sent: 0, failed: 0 };

  const admin = adminClient();
  if (!admin) return { sent: 0, failed: 0 };

  const { data } = await admin
    .from("push_subscriptions")
    .select("id,endpoint,p256dh,auth")
    .eq("user_id", userId);

  const subscriptions = (data ?? []) as SubscriptionRow[];
  if (subscriptions.length === 0) return { sent: 0, failed: 0 };

  const payload = JSON.stringify({
    title: message.title,
    body: message.body ?? "",
    url: message.url ?? "/notifications",
    tag: message.tag,
  });

  let sent = 0;
  let failed = 0;
  const stale: number[] = [];

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          payload,
          { TTL: 60 * 60 },
        );
        sent += 1;
      } catch (error) {
        failed += 1;
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          stale.push(subscription.id);
        }
      }
    }),
  );

  if (stale.length > 0) {
    await admin.from("push_subscriptions").delete().in("id", stale);
  }

  return { sent, failed };
}
