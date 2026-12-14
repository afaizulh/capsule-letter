import Link from "next/link";
import { Mail } from "lucide-react";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 ${className}`}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-neutral-900 text-white">
        <Mail size={18} />
      </span>
      <span className="text-lg font-bold tracking-tight">
        Capsule<span className="text-brand">Letter</span>
      </span>
    </Link>
  );
}
