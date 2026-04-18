"use client";

import { Shell } from "@/components/Shell";
import { PublicHeader } from "@/components/PublicHeader";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

function isPublicPath(pathname: string) {
  if (pathname === "/" || pathname === "/login") return true;
  if (pathname.startsWith("/report")) return true;
  return false;
}

export function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isPublicPath(pathname)) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <PublicHeader />
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
        </div>
        <main className="relative mx-auto max-w-[1400px] px-4 py-6 sm:px-6">{children}</main>
      </div>
    );
  }
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-white/45">
          Loading…
        </div>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}
