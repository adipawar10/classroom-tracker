import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const buildings = await prisma.building.findMany({
    orderBy: { code: "asc" },
    include: {
      rooms: { orderBy: { roomNumber: "asc" }, select: { id: true, roomNumber: true, floor: true } },
    },
  });
  return NextResponse.json(buildings);
}
