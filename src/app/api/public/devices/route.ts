import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const roomId = new URL(request.url).searchParams.get("roomId");
  if (!roomId) {
    return NextResponse.json({ error: "roomId is required" }, { status: 400 });
  }
  const devices = await prisma.device.findMany({
    where: { roomId },
    orderBy: { label: "asc" },
    include: { deviceType: true },
  });
  return NextResponse.json(devices);
}
