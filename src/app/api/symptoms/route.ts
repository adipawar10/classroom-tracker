import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const symptoms = await prisma.symptom.findMany({
    orderBy: { label: "asc" },
    include: { deviceType: { select: { id: true, name: true } } },
  });
  return NextResponse.json(symptoms);
}
