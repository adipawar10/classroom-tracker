import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roomId = searchParams.get("roomId");

  const devices = await prisma.device.findMany({
    where: roomId ? { roomId } : undefined,
    orderBy: [{ room: { roomNumber: "asc" } }, { label: "asc" }],
    include: {
      deviceType: true,
      room: { include: { building: { select: { code: true, name: true } } } },
    },
  });
  return NextResponse.json(devices);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { roomId, deviceTypeId, label, model, serialNumber, status, notes } = body;
  if (!roomId || !deviceTypeId || !label) {
    return NextResponse.json({ error: "roomId, deviceTypeId, and label are required" }, { status: 400 });
  }
  const device = await prisma.device.create({
    data: {
      roomId,
      deviceTypeId,
      label: String(label),
      model: model ?? null,
      serialNumber: serialNumber ?? null,
      status: status ?? "OPERATIONAL",
      notes: notes ?? null,
    },
    include: { deviceType: true, room: { include: { building: true } } },
  });
  return NextResponse.json(device, { status: 201 });
}
