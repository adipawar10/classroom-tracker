import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-server";
import { Badge } from "@/components/Badge";
import { FilterBar } from "./ui/FilterBar";

type Search = Record<string, string | string[] | undefined>;

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const viewMine = sp.view === "mine";

  const status = typeof sp.status === "string" ? sp.status : "ALL";
  const buildingId = typeof sp.buildingId === "string" ? sp.buildingId : "";
  const roomId = typeof sp.roomId === "string" ? sp.roomId : "";
  const deviceTypeId = typeof sp.deviceTypeId === "string" ? sp.deviceTypeId : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const dateFrom = typeof sp.dateFrom === "string" ? sp.dateFrom : "";
  const dateTo = typeof sp.dateTo === "string" ? sp.dateTo : "";

  const assigneeFilter =
    viewMine && user && (user.role === "TECHNICIAN" || user.role === "ADMIN")
      ? { assigneeId: user.id }
      : {};

  const [tickets, buildings, rooms, deviceTypes] = await Promise.all([
    prisma.ticket.findMany({
      where: {
        ...assigneeFilter,
        ...(status && status !== "ALL" ? { status } : {}),
        ...(roomId ? { roomId } : {}),
        ...(buildingId ? { room: { buildingId } } : {}),
        ...(deviceTypeId ? { device: { deviceTypeId } } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { description: { contains: q } },
                { id: { contains: q } },
              ],
            }
          : {}),
        ...(dateFrom || dateTo
          ? {
              createdAt: {
                ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
                ...(dateTo ? { lte: new Date(dateTo) } : {}),
              },
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 150,
      include: {
        room: { include: { building: true } },
        device: { include: { deviceType: true } },
        reporter: { select: { name: true } },
        assignee: { select: { name: true } },
        symptoms: { include: { symptom: true } },
      },
    }),
    prisma.building.findMany({ orderBy: { code: "asc" } }),
    prisma.room.findMany({
      orderBy: [{ building: { code: "asc" } }, { roomNumber: "asc" }],
      include: { building: { select: { code: true } } },
    }),
    prisma.deviceType.findMany({ orderBy: { name: "asc" } }),
  ]);

  const isTech = user?.role === "TECHNICIAN";
  const title = viewMine && isTech ? "My assignments" : "Tickets";
  const subtitle =
    viewMine && isTech
      ? "Tickets assigned to you by an administrator. Open one to work it or run auto-diagnosis."
      : "Search and filter by building, room, device type, status, and date range.";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-white/55">{subtitle}</p>
        </div>
        <Link
          href="/tickets/new"
          className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/15"
        >
          New ticket
        </Link>
      </div>

      <FilterBar
        buildings={buildings}
        rooms={rooms}
        deviceTypes={deviceTypes}
        showMineToggle={isTech}
        viewMine={viewMine && isTech}
      />

      <div className="glass overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-white/45">
              <tr>
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Device</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Opened</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tickets.map((t) => (
                <tr key={t.id} className="transition hover:bg-white/[0.03]">
                  <td className="px-4 py-3 align-top">
                    <Link href={`/tickets/${t.id}`} className="font-medium text-emerald-200 hover:text-emerald-100">
                      {t.title}
                    </Link>
                    <div className="mt-1 line-clamp-2 text-xs text-white/45">{t.description}</div>
                    {t.symptoms.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {t.symptoms.slice(0, 3).map((s) => (
                          <span
                            key={s.symptomId}
                            className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] text-white/55"
                          >
                            {s.symptom.code}
                          </span>
                        ))}
                        {t.symptoms.length > 3 && (
                          <span className="text-[10px] text-white/35">+{t.symptoms.length - 3}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top text-white/70">
                    {t.room.building.code} {t.room.roomNumber}
                  </td>
                  <td className="px-4 py-3 align-top text-white/70">
                    {t.device ? (
                      <>
                        <div>{t.device.deviceType.name}</div>
                        <div className="text-xs text-white/40">{t.device.label}</div>
                      </>
                    ) : (
                      <span className="text-white/35">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <Badge kind={t.status as "OPEN"}>{t.status.replaceAll("_", " ")}</Badge>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <Badge kind={t.priority as "LOW"}>{t.priority}</Badge>
                  </td>
                  <td className="px-4 py-3 align-top text-xs text-white/50">
                    {t.createdAt.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {tickets.length === 0 && (
          <div className="px-4 py-12 text-center text-sm text-white/45">
            {viewMine && isTech
              ? "No tickets are assigned to you yet. Ask an administrator to assign work from a ticket’s Assignment panel."
              : "No tickets match these filters."}
          </div>
        )}
      </div>
    </div>
  );
}
