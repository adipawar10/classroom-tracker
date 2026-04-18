import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const types = await prisma.deviceType.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(types);
}
