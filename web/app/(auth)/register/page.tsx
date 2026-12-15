import Link from "next/link";
import { RegisterForm } from "@/components/auth-forms";

export default function RegisterPage() {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
        Create account
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">
        Create your account
      </h1>
      <p className="mb-5 mt-1 text-sm text-neutral-500">
        Start writing letters to the person you are becoming.
      </p>

      <RegisterForm />

      <p className="mt-6 text-center text-sm text-neutral-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-neutral-900 hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
