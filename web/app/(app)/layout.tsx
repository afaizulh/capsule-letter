import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { getCurrentUser } from "@/lib/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const current = await getCurrentUser();
  if (!current?.user) redirect("/login");

  const name =
    current.profile?.name || current.user.email?.split("@")[0] || "User";
  const role = current.profile?.role ?? "user";

  return (
    <div className="min-h-screen">
      <Sidebar name={name} role={role} />
      <div className="md:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
