import { CalendarClock, Heart, Lock } from "lucide-react";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  {
    icon: Lock,
    title: "Sealed until the date you choose",
    body: "Every capsule locks automatically so the words stay safe until they are meant to be read.",
  },
  {
    icon: CalendarClock,
    title: "A reminder when it opens",
    body: "Get a nudge one day before and on the morning your letter becomes readable.",
  },
  {
    icon: Heart,
    title: "Share only when you want to",
    body: "Keep letters private or publish them anonymously for likes and kind comments.",
  },
];

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const current = await getCurrentUser();
  if (current?.user) redirect("/");

  return (
    <div className="relative min-h-screen overflow-hidden bg-neutral-950">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-[34rem] w-[34rem] rounded-full bg-orange-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.06),transparent_45%)]" />
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8">
        <section
          style={{ viewTransitionName: "auth-aside" }}
          className="hidden lg:block"
        >
          <Brand inverse />
          <p className="mt-12 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            Time capsule letters
          </p>
          <h2 className="mt-3 max-w-lg text-4xl font-bold leading-[1.1] tracking-tight text-white">
            Write today. Open it when the time is right.
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-neutral-400">
            Seal a letter to your future self, lock it until the date you
            choose, and come back when it is ready to be read.
          </p>

          <ul className="mt-9 space-y-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex gap-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-brand">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {feature.title}
                    </p>
                    <p className="mt-0.5 max-w-sm text-sm leading-relaxed text-neutral-400">
                      {feature.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="w-full max-w-md justify-self-center lg:justify-self-end">
          <div className="mb-6 flex justify-center lg:hidden">
            <Brand inverse />
          </div>

          <div className="rounded-3xl border border-white/10 bg-white p-6 shadow-[0_24px_80px_-32px_rgba(0,0,0,0.65)] sm:p-8">
            {children}
          </div>

          <p className="mt-4 text-center text-xs leading-relaxed text-neutral-500">
            Private by default. Only public letters can be liked or commented
            on.
          </p>
        </div>
      </div>
    </div>
  );
}
