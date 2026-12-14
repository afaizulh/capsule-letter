import Link from "next/link";
import { Brand } from "@/components/brand";
import { RegisterForm } from "@/components/auth-forms";

export default function RegisterPage() {
  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6 flex justify-center">
        <Brand />
      </div>

      <h1 className="text-xl font-bold tracking-tight">Create your account</h1>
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
