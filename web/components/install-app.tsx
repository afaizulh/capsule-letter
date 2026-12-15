"use client";

import { CheckCircle2, Download, Share, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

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

export function InstallApp() {
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform>("desktop");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setPlatform(detectPlatform());

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    }

    function handleInstalled() {
      setInstalled(true);
      setPromptEvent(null);
      setMessage("Capsule Letter is installed on this device.");
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function handleInstall() {
    if (installed) return;

    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      setPromptEvent(null);

      if (choice.outcome === "accepted") {
        setInstalled(true);
        setMessage("Capsule Letter is installing.");
      } else {
        setMessage(
          "Installation was dismissed. You can install it anytime from this page.",
        );
      }
      return;
    }

    if (platform === "ios") {
      setMessage(
        "Open the Share menu in Safari, then choose Add to Home Screen.",
      );
      return;
    }

    if (platform === "android") {
      setMessage(
        "Open the browser menu (three dots), then choose Install app or Add to Home screen.",
      );
      return;
    }

    setMessage(
      "Use the install icon in the address bar, or open the browser menu and choose Install Capsule Letter.",
    );
  }

  const hint =
    platform === "ios"
      ? "On iPhone and iPad, install from Safari's Share menu."
      : platform === "android"
        ? "On Android, use Chrome's menu and choose Install app."
        : "On desktop, use the install icon in your browser's address bar.";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand-strong-hover">
          <Smartphone size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm text-neutral-600">
            Add the app to your home screen for quick access, a full-screen
            window, and offline support.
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
              Install app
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
