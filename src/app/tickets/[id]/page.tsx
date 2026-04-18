import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TicketDetail } from "./TicketDetail";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      room: { include: { building: true } },
      device: { include: { deviceType: true } },
      reporter: true,
      assignee: true,
      symptoms: { include: { symptom: true } },
      workLogs: { include: { author: true }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!ticket) notFound();

  const serialized = {
    ...ticket,
    createdAt: ticket.createdAt.toISOString(),
    closedAt: ticket.closedAt?.toISOString() ?? null,
    workLogs: ticket.workLogs.map((w) => ({
      ...w,
      createdAt: w.createdAt.toISOString(),
    })),
  };

  return (
    <div className="space-y-6">
      <TicketDetail ticket={serialized} />
    </div>
  );
}
