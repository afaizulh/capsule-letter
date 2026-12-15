"use client";

import { CheckCircle2, Download, Share, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import {
  clearDeferredInstallPrompt,
  useDeferredInstallPrompt,
} from "@/components/install-prompt";

type Platform = "ios" | "android" | "desktop";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function InstallApp() {
  const promptEvent = useDeferredInstallPrompt();
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform>("desktop");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isStandalone());

    function handleInstalled() {
      clearDeferredInstallPrompt();
      setInstalled(true);
      setMessage("Capsule Letter is installed on this device.");
    }

    window.addEventListener("appinstalled", handleInstalled);
    return () => window.removeEventListener("appinstalled", handleInstalled);
  }, []);

  async function handleInstall() {
    if (installed) return;

    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      clearDeferredInstallPrompt();

      if (choice.outcome === "accepted") {
        setInstalled(true);
        setMessage("Capsule Letter is installing.");
      } else {
        setMessage(
          "No problem — Capsule Letter works fine in your browser tab too.",
        );
      }
      return;
    }

    if (platform === "ios") {
      setMessage(
        "In Safari, use Share → Add to Home Screen only if you want an optional shortcut. Otherwise, keep using the browser tab.",
      );
      return;
    }

    if (platform === "android") {
      setMessage(
        "This browser hasn't offered an install prompt. You can keep using Capsule Letter in your browser, or check the browser menu for Install app if you want a full-screen window.",
      );
      return;
    }

    setMessage(
      "No install prompt is available right now. Capsule Letter works normally in this browser tab.",
    );
  }

  const hint =
    platform === "ios"
      ? "iOS: Add to Home Screen is optional. Safari has no install prompt."
      : platform === "android"
        ? "Android: install is optional. The browser version works without it."
        : "Desktop: install only adds an optional app window. The browser version works without it.";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand-strong-hover">
          <Smartphone size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm text-neutral-600">
            Capsule Letter runs in your browser without installing anything.
            Installing only adds an optional full-screen window.
          </p>
          {installed ? (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-green-700">
              <CheckCircle2 size={14} aria-hidden="true" />
              Installed on this device
            </p>
          ) : (
            <p className="mt-2 text-xs text-neutral-500">{hint}</p>
          )}
        </div>
      </div>

      <div className="sm:shrink-0">
        <button
          type="button"
          onClick={handleInstall}
          disabled={installed}
          className="btn btn-primary w-full sm:w-auto"
        >
          {installed ? (
            <>
              <CheckCircle2 size={16} aria-hidden="true" />
              Installed
            </>
          ) : platform === "ios" ? (
            <>
              <Share size={16} aria-hidden="true" />
              Add to Home Screen
            </>
          ) : (
            <>
              <Download size={16} aria-hidden="true" />
              Install app
            </>
          )}
        </button>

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
