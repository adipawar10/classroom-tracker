import Link from "next/link";
import { Activity, ArrowRight, Lock } from "lucide-react";

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-2xl flex-col justify-center px-4 py-16">
      <div className="glass rounded-2xl p-8 sm:p-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Classroom IQ</h1>
            <p className="text-sm text-white/50">Campus classroom issue tracking</p>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-white/65">
          Report AV problems in any teaching space without an account. AV operations staff sign in to triage, assign
          technicians, and close the loop.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/report"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/15"
          >
            Report an issue
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-white/90 hover:bg-white/10"
          >
            <Lock className="h-4 w-4 opacity-80" />
            Staff sign in
          </Link>
        </div>
      </div>
      <p className="mt-8 text-center text-xs text-white/35">
        Public reports do not require login. Technicians and administrators use email and password.
      </p>
    </div>
  );
}
