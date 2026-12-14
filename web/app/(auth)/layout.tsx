import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const current = await getCurrentUser();
  if (current?.user) redirect("/");

  return (
    <div className="grid min-h-screen place-items-center bg-neutral-100 px-4 py-10">
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
