"use server";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export interface PushSubscriptionInput {
  endpoint?: string;
  p256dh?: string;
  auth?: string;
  userAgent?: string;
}

export async function savePushSubscription(
  input: PushSubscriptionInput,
): Promise<ActionResult> {
  const current = await getCurrentUser();
  if (!current?.user) return { error: "Please log in again." };

  const endpoint = input.endpoint?.trim();
  const p256dh = input.p256dh?.trim();
  const auth = input.auth?.trim();

  if (!endpoint || !p256dh || !auth) {
    return { error: "Invalid push subscription." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: current.user.id,
      endpoint,
      p256dh,
      auth,
      user_agent: input.userAgent?.slice(0, 255) ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" },
  );

  if (error) return { error: error.message };
  return { success: "Notifications enabled." };
}

export async function removePushSubscription(
  endpoint: string,
): Promise<ActionResult> {
  const current = await getCurrentUser();
  if (!current?.user) return { error: "Please log in again." };
  if (!endpoint) return { error: "Invalid push subscription." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint)
    .eq("user_id", current.user.id);

  if (error) return { error: error.message };
  return { success: "Notifications disabled." };
}
