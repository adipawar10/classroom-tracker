import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const rooms = await prisma.room.findMany({
    orderBy: [{ building: { code: "asc" } }, { roomNumber: "asc" }],
    include: { building: { select: { id: true, code: true, name: true } } },
  });
  return NextResponse.json(rooms);
}
