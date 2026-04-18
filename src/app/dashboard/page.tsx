import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/Badge";
import { ArrowRight, Cpu, Layers, Ticket as TicketIcon, Wrench } from "lucide-react";

export default async function DashboardPage() {
  const [open, inProgress, totalRooms, totalDevices, recent] = await Promise.all([
    prisma.ticket.count({ where: { status: "OPEN" } }),
    prisma.ticket.count({ where: { status: "IN_PROGRESS" } }),
    prisma.room.count(),
    prisma.device.count(),
    prisma.ticket.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        room: { include: { building: true } },
        device: { include: { deviceType: true } },
        assignee: { select: { name: true } },
      },
    }),
  ]);

  const statCards = [
    { label: "Open tickets", value: open, icon: TicketIcon, hint: "Needs triage or assignment" },
    { label: "In progress", value: inProgress, icon: Wrench, hint: "Technicians actively working" },
    { label: "Rooms tracked", value: totalRooms, icon: Layers, hint: "Across all buildings" },
    { label: "Devices inventoried", value: totalDevices, icon: Cpu, hint: "Projectors, PCs, audio, control" },
  ];

  return (
    <div className="space-y-10 pb-24 lg:pb-10">
      <section className="glass relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300/90">
            Operations dashboard
          </p>
          <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Keep every teaching space reliable — from HDMI glitches to projector lamps.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60">
            Triage incoming reports, assign AV technicians, capture resolutions, and run analytics.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/tickets/new"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
            >
              Internal ticket
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/diagnosis"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/90 transition hover:bg-white/10"
            >
              Auto-diagnosis
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((s) => (
          <div key={s.label} className="glass rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-white/50">{s.label}</div>
                <div className="mt-2 text-3xl font-semibold tabular-nums">{s.value}</div>
                <div className="mt-2 text-xs text-white/45">{s.hint}</div>
              </div>
              <div className="rounded-xl bg-white/5 p-2 ring-1 ring-white/10">
                <s.icon className="h-5 w-5 text-emerald-200/90" />
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="glass rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Recent activity</h2>
            <p className="text-sm text-white/55">Latest tickets across buildings — click through for full history.</p>
          </div>
          <Link href="/tickets" className="text-sm font-medium text-emerald-300 hover:text-emerald-200">
            View all tickets
          </Link>
        </div>
        <div className="mt-5 divide-y divide-white/5">
          {recent.map((t) => (
            <Link
              key={t.id}
              href={`/tickets/${t.id}`}
              className="flex flex-col gap-2 py-4 transition first:pt-0 hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{t.title}</div>
                <div className="mt-1 text-xs text-white/50">
                  {t.room.building.code} {t.room.roomNumber}
                  {t.device ? ` · ${t.device.deviceType.name}` : ""}
                  {t.assignee ? ` · ${t.assignee.name}` : ""}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge kind={t.status as "OPEN"}>{t.status.replaceAll("_", " ")}</Badge>
                <Badge kind={t.priority as "LOW"}>{t.priority}</Badge>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
