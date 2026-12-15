"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "capsule-install-dismissed-at";
const DISMISS_MS = 30 * 24 * 60 * 60 * 1000;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<
  (event: BeforeInstallPromptEvent | null) => void
>();

function emit() {
  listeners.forEach((listener) => listener(deferredPrompt));
}

export function clearDeferredInstallPrompt() {
  deferredPrompt = null;
  emit();
}

export function useDeferredInstallPrompt() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(
    deferredPrompt,
  );

  useEffect(() => {
    const handler = (event: BeforeInstallPromptEvent | null) => {
      setPrompt(event);
    };
    listeners.add(handler);
    if (deferredPrompt) setPrompt(deferredPrompt);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  return prompt;
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function dismissedRecently() {
  const value = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
  return value > 0 && Date.now() - value < DISMISS_MS;
}

export function InstallPromptBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      deferredPrompt = event as BeforeInstallPromptEvent;
      emit();
      if (!dismissedRecently()) {
        setVisible(true);
      }
    }

    function handleInstalled() {
      clearDeferredInstallPrompt();
      setVisible(false);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    if (deferredPrompt && !dismissedRecently()) {
      setVisible(true);
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function install() {
    const prompt = deferredPrompt;
    if (!prompt) return;

    await prompt.prompt();
    const choice = await prompt.userChoice;
    clearDeferredInstallPrompt();
    setVisible(false);

    if (choice.outcome !== "accepted") {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    }
  }

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Install Capsule Letter"
      className="fixed inset-x-4 bottom-4 z-50 pb-[env(safe-area-inset-bottom)] md:left-auto md:right-4 md:max-w-sm"
    >
      <div className="card flex items-center gap-3 p-4 shadow-[0_24px_60px_-24px_rgba(23,23,23,0.45)]">
        <Image
          src="/icon-192.png"
          alt=""
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-xl"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            Install Capsule Letter
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">
            Open it full-screen like an app. Optional — it works in your browser
            too.
          </p>
        </div>
        <button
          type="button"
          onClick={install}
          className="btn btn-primary shrink-0 px-3 py-2"
        >
          Install
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="btn-icon shrink-0"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
