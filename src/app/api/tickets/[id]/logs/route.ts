import { prisma } from "@/lib/prisma";
import { canMaintainTickets, getCurrentUser, isAdmin } from "@/lib/auth-server";
import { NextResponse } from "next/server";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer || !canMaintainTickets(viewer.role)) {
    return NextResponse.json({ error: "Only maintenance staff can add work logs." }, { status: 403 });
  }

  const { id: ticketId } = await params;
  const body = await request.json();
  const { authorId, note, hoursWorked } = body;
  if (!authorId || !note) {
    return NextResponse.json({ error: "authorId and note are required" }, { status: 400 });
  }

  const author = await prisma.user.findUnique({ where: { id: authorId } });
  if (!author || (author.role !== "TECHNICIAN" && author.role !== "ADMIN")) {
    return NextResponse.json({ error: "Work logs must be authored by maintenance staff." }, { status: 400 });
  }

  if (!isAdmin(viewer.role) && viewer.role === "TECHNICIAN" && authorId !== viewer.id) {
    return NextResponse.json({ error: "You can only file work logs under your own account." }, { status: 403 });
  }

  const log = await prisma.workLog.create({
    data: {
      ticketId,
      authorId,
      note: String(note),
      hoursWorked: hoursWorked != null ? Number(hoursWorked) : 0,
    },
    include: { author: true },
  });

  return NextResponse.json(log, { status: 201 });
}
