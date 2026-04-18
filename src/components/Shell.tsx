"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  LayoutDashboard,
  LogOut,
  MapPin,
  Sparkles,
  Ticket,
  UserCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Me = { id: string; email: string; name: string; role: string };

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard };

function buildNav(me: Me | null): NavItem[] {
  const tail: NavItem[] = [
    { href: "/rooms", label: "Rooms & devices", icon: MapPin },
    { href: "/diagnosis", label: "Auto-diagnosis", icon: Sparkles },
    { href: "/explorer", label: "Analytics", icon: BarChart3 },
  ];

  if (me?.role === "TECHNICIAN") {
    return [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/tickets?view=mine", label: "My assignments", icon: UserCheck },
      { href: "/tickets", label: "All tickets", icon: Ticket },
      ...tail,
    ];
  }

  const core: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/tickets", label: "Tickets", icon: Ticket },
    ...tail,
  ];

  if (me?.role === "ADMIN") {
    return [...core, { href: "/users", label: "Team", icon: Users }];
  }
  return core;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user));
  }, []);

  const nav = useMemo(() => buildNav(me), [me]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function navActive(href: string) {
    try {
      const u = new URL(href, "https://example.com");
      const path = u.pathname;
      const wantsMine = u.searchParams.get("view") === "mine";
      if (path === "/tickets") {
        const onTickets = pathname === "/tickets";
        const currentMine = searchParams.get("view") === "mine";
        if (wantsMine) return onTickets && currentMine;
        return onTickets && !currentMine;
      }
      if (path === "/dashboard") return pathname === "/dashboard";
      return pathname === path || pathname.startsWith(`${path}/`);
    } catch {
      return false;
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>
      <div className="relative mx-auto flex min-h-screen max-w-[1400px] gap-0 lg:gap-8">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-white/5 bg-black/20 px-4 py-8 backdrop-blur lg:flex">
          <div className="mb-8 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">Classroom IQ</div>
              <div className="text-xs text-white/50">Operations</div>
            </div>
          </div>
          {me && (
            <div className="mb-6 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs">
              <div className="truncate font-medium text-white/90">{me.name}</div>
              <div className="truncate text-white/45">{me.email}</div>
              <div className="mt-1 text-[10px] uppercase tracking-wide text-emerald-300/80">{me.role}</div>
              <button
                type="button"
                onClick={() => void logout()}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 py-1.5 text-[11px] text-white/70 hover:bg-white/5"
              >
                <LogOut className="h-3 w-3" />
                Sign out
              </button>
            </div>
          )}
          <nav className="flex flex-1 flex-col gap-1">
            {nav.map((item) => {
              const active = navActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-white/10 text-white shadow-inner shadow-white/5"
                      : "text-white/60 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4 opacity-80" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto space-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/50">
            <Link href="/report" className="block text-emerald-300/90 hover:text-emerald-200">
              Public report form →
            </Link>
            <div className="text-[10px] leading-snug text-white/40">Instructors and students use the link above without signing in.</div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/5 bg-[var(--bg)]/80 px-4 py-3 backdrop-blur lg:hidden">
            <div className="flex items-center gap-2 font-semibold">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
                <Activity className="h-4 w-4" />
              </span>
              <span className="truncate text-sm">Classroom IQ</span>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-white/70"
            >
              Sign out
            </button>
          </header>
          <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-10 lg:pb-10">{children}</main>
        </div>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-black/40 backdrop-blur lg:hidden">
        <div className="flex max-w-full overflow-x-auto px-1 py-2">
          {nav.map((item) => {
            const active = navActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-w-[4.5rem] flex-1 flex-col items-center gap-0.5 rounded-lg py-2 text-[10px] font-medium",
                  active ? "text-emerald-300" : "text-white/45",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label.split(" ")[0]}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
