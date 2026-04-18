"use client";

import Link from "next/link";
import { Activity } from "lucide-react";

export function PublicHeader() {
  return (
    <header className="border-b border-white/10 bg-black/30 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-white/90">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
            <Activity className="h-4 w-4" />
          </span>
          Classroom IQ
        </Link>
        <nav className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/report" className="rounded-lg px-3 py-1.5 text-white/70 hover:bg-white/5 hover:text-white">
            Report an issue
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/90 hover:bg-white/10"
          >
            Staff sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
