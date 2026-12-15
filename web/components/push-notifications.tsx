"use client";

import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  removePushSubscription,
  savePushSubscription,
} from "@/lib/actions/push";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(
  base64String: string,
): Uint8Array<ArrayBuffer> {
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

function subscriptionKeys(subscription: PushSubscription) {
  const json = subscription.toJSON();
  return {
    endpoint: subscription.endpoint,
    p256dh: json.keys?.p256dh ?? "",
    auth: json.keys?.auth ?? "",
  };
}

function describeError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "InvalidStateError") {
      return "The browser could not activate the push service for this site. Hard-refresh the page (Ctrl+Shift+R), then try again. (InvalidStateError)";
    }
    if (error.name === "NotAllowedError") {
      return "Push permission is not allowed for this site. Allow Notifications in the address-bar site settings, then reload. (NotAllowedError)";
    }
    if (error.name === "AbortError") {
      return "The push service rejected the subscription (AbortError). If permission shows as granted, the browser likely has notifications blocked at the OS level or this isn't a secure, supported context — check the browser's site notification setting and try a signed-in browser tab. Only if this persists everywhere, verify NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are a matching pair and redeploy.";
    }
    if (error.name === "InvalidAccessError") {
      return "The VAPID public key is invalid. Set NEXT_PUBLIC_VAPID_PUBLIC_KEY to a valid 65-byte uncompressed P-256 key from `npx web-push generate-vapid-keys`, then redeploy. (InvalidAccessError)";
    }
    return `${error.message} (${error.name})`;
  }
  if (error instanceof Error) {
    if (/No active Service Worker/i.test(error.message)) {
      return "The service worker is not active yet. Wait a few seconds, hard-refresh (Ctrl+Shift+R), then try again.";
    }
    if (/applicationServerKey/i.test(error.message)) {
      return "The push key on this deployment is missing or invalid. Set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY as a matching pair, then redeploy.";
    }
    return error.message;
  }
  return "Could not enable notifications on this device.";
}

export function PushNotifications() {
  const [supported, setSupported] = useState(false);
  const [configured] = useState(Boolean(VAPID_PUBLIC_KEY));
  const [permission, setPermission] = useState<NotificationPermission>(
    "default",
  );
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false);
  const busyRef = useRef(false);
  const savedEndpointRef = useRef<string | null>(null);
  const subscriptionRef = useRef<PushSubscription | null>(null);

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

      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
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
        if (!cancelled) {
          savedEndpointRef.current = subscription?.endpoint ?? null;
          subscriptionRef.current = subscription;
          setSubscribed(Boolean(subscription));
        }
      } catch {
        if (!cancelled) setSubscribed(false);
      }
    }

    void detect();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!supported || !("Notification" in window)) return;

    function handlePermissionChange() {
      setPermission(Notification.permission);
    }

    // Not all browsers expose `permissionchange`, and the `Notification`
    // constructor itself may not be an EventTarget. Feature-detect both:
    // attach the event when available, and always re-check permission when
    // the window regains focus (user just changed site settings).
    function handleFocus() {
      setPermission(Notification.permission);
    }

    let target: EventTarget | null = null;
    let supportsPermissionChange = false;
    try {
      const candidate = Notification as unknown as EventTarget;
      if (typeof candidate?.addEventListener === "function") {
        target = candidate;
        supportsPermissionChange = true;
      }
    } catch {
      supportsPermissionChange = false;
    }

    try {
      if (supportsPermissionChange && target) {
        target.addEventListener("permissionchange", handlePermissionChange);
      }
    } catch {
      supportsPermissionChange = false;
    }

    window.addEventListener("focus", handleFocus);
    handleFocus();

    return () => {
      try {
        if (supportsPermissionChange && target) {
          target.removeEventListener(
            "permissionchange",
            handlePermissionChange,
          );
        }
      } catch {
        // Listener registration is best-effort; focus re-check still covers it.
      }
      window.removeEventListener("focus", handleFocus);
    };
  }, [supported]);

  async function persist(
    subscription: PushSubscription,
  ): Promise<string | null> {
    const keys = subscriptionKeys(subscription);
    if (!keys.endpoint || !keys.p256dh || !keys.auth) {
      return "This browser returned an incomplete subscription. Try again.";
    }

    const saved = await savePushSubscription({
      ...keys,
      userAgent: navigator.userAgent,
    });

    if (saved.error) {
      return saved.error;
    }

    savedEndpointRef.current = keys.endpoint;
    subscriptionRef.current = subscription;
    setSubscribed(true);
    return null;
  }

  async function enable() {
    if (busyRef.current) return;
    if (!configured || !VAPID_PUBLIC_KEY) {
      setMessage("Push notifications are not configured on this server.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setMessage(null);

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === "denied") {
        setMessage(
          "Notifications are blocked for this site. Use the lock/tune icon beside the address bar → Notifications → Allow, then reload this page.",
        );
        return;
      }

      if (result !== "granted") {
        setMessage(
          "Permission was not granted. Click Enable notifications again and choose Allow.",
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription =
        await registration.pushManager.getSubscription();

      // Replace a stale subscription from an old VAPID key or browser context.
      if (subscription) {
        const expected = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
        const actual = new Uint8Array(
          (subscription.options.applicationServerKey as ArrayBuffer | null) ??
            new ArrayBuffer(0),
        );
        const changed =
          actual.length !== expected.length ||
          expected.some((value, index) => value !== actual[index]);
        if (changed) {
          const oldEndpoint = subscription.endpoint;
          await subscription.unsubscribe();
          if (savedEndpointRef.current === oldEndpoint) {
            savedEndpointRef.current = null;
          }
          subscriptionRef.current = null;
          subscription = null;
        }
      }

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }

      const error = await persist(subscription);

      if (error) {
        setMessage(error);
        return;
      }

      setMessage(
        "Notifications are on for this device, even when Capsule Letter is closed.",
      );
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function disable() {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setMessage(null);

    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription =
        subscriptionRef.current ??
        (registration
          ? await registration.pushManager.getSubscription()
          : null);

      const endpoint = subscription?.endpoint ?? savedEndpointRef.current;

      if (endpoint) {
        const removed = await removePushSubscription(endpoint);
        if (removed.error) {
          setMessage(removed.error);
          return;
        }
      }

      if (subscription) {
        await subscription.unsubscribe();
      }

      savedEndpointRef.current = null;
      subscriptionRef.current = null;
      setSubscribed(false);
      setMessage("Notifications are off for this device.");
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const denied = supported && permission === "denied";
  const disabled =
    busy || !supported || !configured || iosNeedsInstall || denied;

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
          {denied ? (
            <p className="mt-2 text-xs leading-relaxed text-amber-700">
              Notifications are blocked for this site. Click the lock/tune icon
              beside the address bar → Notifications → Allow, then reload this
              page. If the site uses a different domain, allow notifications
              there instead.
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
