"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronUp, Settings, UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { initials } from "@/lib/format";

export function UserMenu({
  name,
  role,
  onNavigate,
}: {
  name: string;
  role: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  function close() {
    setMenuOpen(false);
    onNavigate?.();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setMenuOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuId}
        aria-label="Open account menu"
        className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors duration-150 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 text-xs font-bold text-brand-strong-hover">
          {initials(name) || "U"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{name}</span>
          <span className="block text-xs capitalize text-neutral-500">
            {role}
          </span>
        </span>
        <ChevronUp
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-neutral-400 transition-transform duration-150 ${
            menuOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {menuOpen ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Account menu"
          className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-[0_12px_32px_-16px_rgba(23,23,23,0.35)]"
        >
          <Link
            href="/profile"
            role="menuitem"
            onClick={close}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:bg-neutral-100"
          >
            <UserRound size={16} aria-hidden="true" />
            Profile
          </Link>
          <Link
            href="/settings"
            role="menuitem"
            onClick={close}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:bg-neutral-100"
          >
            <Settings size={16} aria-hidden="true" />
            Settings
          </Link>
        </div>
      ) : null}
    </div>
  );
}
