import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

const PORTAL_EMAIL = "portal@reports.local";

export async function POST(request: Request) {
  const body = await request.json();
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const priority = typeof body.priority === "string" ? body.priority : "MEDIUM";
  const roomId = typeof body.roomId === "string" ? body.roomId : "";
  const deviceId = body.deviceId ? String(body.deviceId) : null;
  const submitterName = typeof body.submitterName === "string" ? body.submitterName.trim() : "";
  const submitterEmail = typeof body.submitterEmail === "string" ? body.submitterEmail.trim().toLowerCase() : "";
  const symptomIds: string[] = Array.isArray(body.symptomIds) ? body.symptomIds : [];

  if (!title || !description || !roomId || !submitterName || !submitterEmail) {
    return NextResponse.json(
      { error: "Title, description, room, your name, and email are required." },
      { status: 400 },
    );
  }

  const portal = await prisma.user.findUnique({ where: { email: PORTAL_EMAIL } });
  if (!portal) {
    return NextResponse.json({ error: "Public reporting is not configured." }, { status: 500 });
  }

  const ticket = await prisma.ticket.create({
    data: {
      title,
      description,
      priority,
      status: "OPEN",
      roomId,
      deviceId,
      reporterId: portal.id,
      assigneeId: null,
      submitterName,
      submitterEmail,
      symptoms:
        symptomIds.length > 0
          ? { create: symptomIds.map((id: string) => ({ symptomId: id })) }
          : undefined,
    },
    include: {
      room: { include: { building: true } },
      symptoms: { include: { symptom: true } },
    },
  });

  return NextResponse.json(
    { id: ticket.id, title: ticket.title, createdAt: ticket.createdAt },
    { status: 201 },
  );
}
