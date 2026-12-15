import Link from "next/link";
import { Flash } from "@/components/flash";
import { LoginForm } from "@/components/auth-forms";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
        Log in
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">Welcome back</h1>
      <p className="mb-5 mt-1 text-sm text-neutral-500">
        Open your time capsules and keep writing to the person you are becoming.
      </p>

      {error ? (
        <div className="mb-4">
          <Flash error={error} />
        </div>
      ) : null}

      <LoginForm />

      <p className="mt-6 text-center text-sm text-neutral-500">
        No account yet?{" "}
        <Link
          href="/register"
          className="font-semibold text-neutral-900 hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
