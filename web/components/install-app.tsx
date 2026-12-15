"use client";

import { CheckCircle2, Download, Share, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function InstallApp() {
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsIOS(
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
        !(window as unknown as { MSStream?: unknown }).MSStream,
    );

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

    if (isIOS) {
      setMessage(
        "On iPhone and iPad, tap the Share button, then choose Add to Home Screen.",
      );
      return;
    }

    setMessage(
      "Open your browser menu and choose Install app or Add to Home screen.",
    );
  }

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
          ) : null}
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
          ) : isIOS ? (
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
