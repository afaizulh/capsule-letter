import Link from "next/link";
import { Mail } from "lucide-react";

export function Brand({
  className = "",
  inverse = false,
}: {
  className?: string;
  inverse?: boolean;
}) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2 ${
        inverse ? "focus-visible:ring-offset-neutral-950" : ""
      } ${className}`}
    >
      <span
        className={`grid h-9 w-9 place-items-center rounded-xl ${
          inverse ? "bg-white text-neutral-900" : "bg-neutral-900 text-white"
        }`}
      >
        <Mail size={18} aria-hidden="true" />
      </span>
      <span
        className={`text-lg font-bold tracking-tight ${
          inverse ? "text-white" : ""
        }`}
      >
        Capsule<span className="text-brand">Letter</span>
      </span>
    </Link>
  );
}
