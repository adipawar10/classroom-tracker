import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-server";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const u = await getCurrentUser();
  if (u) redirect("/dashboard");

  return (
    <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Staff sign in</h1>
        <p className="mt-2 text-sm text-white/55">
          Administrators and AV technicians only. Everyone else can{" "}
          <Link href="/report" className="text-emerald-300 hover:underline">
            file a public report
          </Link>
          .
        </p>
      </div>
      <LoginForm />
      <p className="mt-8 text-center text-xs text-white/40">
        <Link href="/" className="hover:text-white/60">
          ← Back home
        </Link>
      </p>
    </div>
  );
}
