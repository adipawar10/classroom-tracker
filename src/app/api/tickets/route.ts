import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? undefined;
  const buildingId = searchParams.get("buildingId") ?? undefined;
  const roomId = searchParams.get("roomId") ?? undefined;
  const deviceTypeId = searchParams.get("deviceTypeId") ?? undefined;
  const q = searchParams.get("q")?.trim();
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");

  const tickets = await prisma.ticket.findMany({
    where: {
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
    include: {
      room: { include: { building: true } },
      device: { include: { deviceType: true } },
      reporter: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      symptoms: { include: { symptom: true } },
      _count: { select: { workLogs: true } },
    },
    take: 200,
  });

  return NextResponse.json(tickets);
}

export async function POST(request: Request) {
  const viewer = await getCurrentUser();
  if (!viewer || (viewer.role !== "ADMIN" && viewer.role !== "TECHNICIAN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const {
    title,
    description,
    priority,
    roomId,
    deviceId,
    reporterId,
    status,
    symptomIds,
  } = body;

  if (!title || !description || !roomId || !reporterId) {
    return NextResponse.json(
      { error: "title, description, roomId, and reporterId are required" },
      { status: 400 },
    );
  }

  const ticket = await prisma.ticket.create({
    data: {
      title: String(title),
      description: String(description),
      priority: priority ?? "MEDIUM",
      status: status ?? "OPEN",
      roomId,
      deviceId: deviceId || null,
      reporterId,
      assigneeId: null,
      symptoms: Array.isArray(symptomIds)
        ? { create: symptomIds.map((id: string) => ({ symptomId: id })) }
        : undefined,
    },
    include: {
      room: { include: { building: true } },
      device: { include: { deviceType: true } },
      reporter: true,
      assignee: true,
      symptoms: { include: { symptom: true } },
    },
  });

  return NextResponse.json(ticket, { status: 201 });
}
