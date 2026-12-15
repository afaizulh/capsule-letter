"use client";

import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  removePushSubscription,
  savePushSubscription,
} from "@/lib/actions/push";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

async function ensureRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration();
  if (!existing) {
    await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
  }
  return navigator.serviceWorker.ready;
}

export function PushNotifications() {
  const [supported, setSupported] = useState(false);
  const [configured] = useState(Boolean(VAPID_PUBLIC_KEY));
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function detect() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        return;
      }

      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;

      if (cancelled) return;
      setSupported(true);
      setPermission(Notification.permission);
      setIosNeedsInstall(isIOS && !standalone);

      try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = registration
          ? await registration.pushManager.getSubscription()
          : null;
        if (!cancelled) setSubscribed(Boolean(subscription));
      } catch {
        if (!cancelled) setSubscribed(false);
      }
    }

    detect();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    if (!VAPID_PUBLIC_KEY) {
      setMessage("Push notifications are not configured on this server.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result !== "granted") {
        setMessage(
          "Notifications are blocked. Allow them in your browser settings, then try again.",
        );
        return;
      }

      const registration = await ensureRegistration();
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        }));

      const json = subscription.toJSON();
      const saved = await savePushSubscription({
        endpoint: subscription.endpoint,
        p256dh: json.keys?.p256dh,
        auth: json.keys?.auth,
        userAgent: navigator.userAgent,
      });

      if (saved.error) {
        setMessage(saved.error);
        return;
      }

      setSubscribed(true);
      setMessage(
        "Notifications are on for this device, even when Capsule Letter is closed.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not enable notifications on this device.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage(null);

    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;

      if (subscription) {
        await removePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
      }

      setSubscribed(false);
      setMessage("Notifications are off for this device.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not disable notifications on this device.",
      );
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || !supported || !configured || iosNeedsInstall;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
            subscribed
              ? "bg-green-50 text-green-700"
              : "bg-brand/15 text-brand-strong-hover"
          }`}
        >
          {subscribed ? (
            <BellRing size={20} aria-hidden="true" />
          ) : (
            <Bell size={20} aria-hidden="true" />
          )}
        </span>

        <div>
          <p className="flex items-center gap-2 text-sm font-semibold">
            Desktop and app notifications
            {subscribed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">
                <CheckCircle2 size={12} aria-hidden="true" />
                On
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            Get notified about likes, comments, and opening letters even when the
            app is closed.
          </p>

          {!supported ? (
            <p className="mt-2 text-xs text-amber-700">
              This browser does not support push notifications.
            </p>
          ) : null}
          {supported && !configured ? (
            <p className="mt-2 text-xs text-amber-700">
              Push notifications are not configured on this server yet.
            </p>
          ) : null}
          {iosNeedsInstall ? (
            <p className="mt-2 text-xs text-amber-700">
              On iPhone and iPad, add Capsule Letter to your Home Screen first
              (iOS 16.4 or newer).
            </p>
          ) : null}
          {supported && permission === "denied" ? (
            <p className="mt-2 text-xs text-amber-700">
              Notifications are blocked in this browser. Change the site
              permission to turn them on.
            </p>
          ) : null}
        </div>
      </div>

      <div className="sm:shrink-0">
        {subscribed ? (
          <button
            type="button"
            onClick={disable}
            disabled={busy}
            className="btn btn-secondary w-full sm:w-auto"
          >
            <BellOff size={16} aria-hidden="true" />
            {busy ? "Turning off..." : "Turn off"}
          </button>
        ) : (
          <button
            type="button"
            onClick={enable}
            disabled={disabled}
            className="btn btn-primary w-full sm:w-auto"
          >
            {busy ? (
              <LoaderCircle
                size={16}
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            ) : (
              <Bell size={16} aria-hidden="true" />
            )}
            {busy ? "Enabling..." : "Enable notifications"}
          </button>
        )}

        {message ? (
          <p
            role="status"
            aria-live="polite"
            className="mt-2 max-w-xs text-xs leading-relaxed text-neutral-500"
          >
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
