import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const buildingId = searchParams.get("buildingId");

  const rooms = await prisma.room.findMany({
    where: buildingId ? { buildingId } : undefined,
    orderBy: [{ building: { code: "asc" } }, { roomNumber: "asc" }],
    include: {
      building: { select: { id: true, code: true, name: true } },
      _count: { select: { devices: true, tickets: true } },
    },
  });
  return NextResponse.json(rooms);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { buildingId, roomNumber, floor, capacity, notes } = body;
  if (!buildingId || !roomNumber) {
    return NextResponse.json({ error: "buildingId and roomNumber are required" }, { status: 400 });
  }
  const room = await prisma.room.create({
    data: {
      buildingId,
      roomNumber: String(roomNumber),
      floor: floor != null ? Number(floor) : null,
      capacity: capacity != null ? Number(capacity) : null,
      notes: notes ?? null,
    },
    include: { building: true },
  });
  return NextResponse.json(room, { status: 201 });
}
