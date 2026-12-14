import Link from "next/link";
import { Brand } from "@/components/brand";
import { Flash } from "@/components/flash";
import { LoginForm } from "@/components/auth-forms";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6 flex justify-center">
        <Brand />
      </div>

      <h1 className="text-xl font-bold tracking-tight">Welcome back</h1>
      <p className="mb-5 mt-1 text-sm text-neutral-500">
        Log in to open your time capsules.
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
