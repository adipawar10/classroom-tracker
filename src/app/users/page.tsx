import { getCurrentUser } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import { UsersManager } from "./UsersManager";

export default async function UsersPage() {
  const u = await getCurrentUser();
  if (!u || u.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="mt-1 text-sm text-white/55">
          Create technician logins. Technicians use the same staff sign-in page as administrators.
        </p>
      </div>
      <UsersManager />
    </div>
  );
}
