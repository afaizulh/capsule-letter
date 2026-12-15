import type { Metadata } from "next";
import Link from "next/link";
import { CloudOff, RefreshCw } from "lucide-react";
import { Brand } from "@/components/brand";

export const metadata: Metadata = {
  title: "Offline",
  description: "You are offline. Reconnect to open your capsule letters.",
};

export default function OfflinePage() {
  return (
    <div className="grid min-h-screen place-items-center bg-neutral-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-8 text-center shadow-[0_24px_80px_-32px_rgba(0,0,0,0.65)]">
        <div className="flex justify-center">
          <Brand />
        </div>

        <span className="mx-auto mt-8 grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
          <CloudOff size={26} aria-hidden="true" />
        </span>

        <h1 className="mt-4 text-xl font-bold tracking-tight">
          You are offline
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          Capsule Letter needs a connection to load your letters. Check your
          network, then try again.
        </p>

        <div className="mt-6 flex flex-col gap-2">
          <Link href="/" className="btn btn-primary w-full">
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </Link>
          <p className="text-xs text-neutral-500">
            Your written letters are safe. Nothing is lost while you are offline.
          </p>
        </div>
      </div>
    </div>
  );
}
