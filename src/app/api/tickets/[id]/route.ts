import { prisma } from "@/lib/prisma";
import { canMaintainTickets, getCurrentUser, isAdmin } from "@/lib/auth-server";
import { NextResponse } from "next/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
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
  if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(ticket);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer || !canMaintainTickets(viewer.role)) {
    return NextResponse.json({ error: "Only administrators and maintenance staff can update tickets." }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();

  const existing = await prisma.ticket.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: Record<string, unknown> = {};
  if (body.title != null) data.title = body.title;
  if (body.description != null) data.description = body.description;
  if (body.priority != null) data.priority = body.priority;
  if (body.deviceId !== undefined) data.deviceId = body.deviceId || null;
  if (body.rootCause !== undefined) data.rootCause = body.rootCause;
  if (body.resolutionSummary !== undefined) data.resolutionSummary = body.resolutionSummary;

  if (isAdmin(viewer.role) && body.assigneeId !== undefined) {
    data.assigneeId = body.assigneeId || null;
  }

  const terminal = (s: string) => s === "CLOSED" || s === "RESOLVED";

  if (body.reopen === true) {
    data.status = "OPEN";
    data.closedAt = null;
  } else if (body.status != null) {
    data.status = body.status;
    if (terminal(body.status) && !terminal(existing.status)) {
      data.closedAt = new Date();
    } else if (!terminal(body.status)) {
      data.closedAt = null;
    }
  }

  const ticket = await prisma.ticket.update({
    where: { id },
    data,
    include: {
      room: { include: { building: true } },
      device: { include: { deviceType: true } },
      reporter: true,
      assignee: true,
      symptoms: { include: { symptom: true } },
    },
  });

  return NextResponse.json(ticket);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer || !isAdmin(viewer.role)) {
    return NextResponse.json({ error: "Only administrators can delete tickets." }, { status: 403 });
  }

  const { id } = await params;
  await prisma.ticket.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
