import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const [ticketCounts, openCount, closedCount, roomCount, deviceCount] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.count({ where: { status: "OPEN" } }),
    prisma.ticket.count({ where: { status: { in: ["CLOSED", "RESOLVED"] } } }),
    prisma.room.count(),
    prisma.device.count(),
  ]);

  const byStatus = await prisma.ticket.groupBy({
    by: ["status"],
    _count: { status: true },
  });

  const byPriority = await prisma.ticket.groupBy({
    by: ["priority"],
    _count: { priority: true },
  });

  return NextResponse.json({
    ticketCounts: { total: ticketCounts, open: openCount, closed: closedCount },
    rooms: roomCount,
    devices: deviceCount,
    byStatus,
    byPriority,
  });
}
