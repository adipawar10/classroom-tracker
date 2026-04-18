import { recommendForSymptoms } from "@/lib/diagnosis";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  const symptomIds: string[] = body.symptomIds ?? [];
  const deviceId: string | null | undefined = body.deviceId;
  const excludeTicketId: string | null | undefined = body.excludeTicketId;

  if (!Array.isArray(symptomIds) || symptomIds.length === 0) {
    return NextResponse.json({ error: "symptomIds must be a non-empty array" }, { status: 400 });
  }

  const recommendations = await recommendForSymptoms(symptomIds, {
    deviceId,
    excludeTicketId: excludeTicketId || null,
  });
  return NextResponse.json({ recommendations });
}
