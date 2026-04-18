import { answerTechnicianQuestion } from "@/lib/ask-ai";
import { canMaintainTickets, getCurrentUser } from "@/lib/auth-server";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

type Body = {
  question?: string;
  ticketId?: string | null;
  /** When not loading a ticket, optional lines built on the diagnosis page (symptoms + device). */
  diagnosisSummary?: string | null;
};

function summarizeTicket(t: {
  title: string;
  description: string;
  status: string;
  priority: string;
  room: { building: { code: string }; roomNumber: string };
  device: null | { label: string; deviceType: { name: string } };
  symptoms: { symptom: { code: string; label: string } }[];
  rootCause: string | null;
  resolutionSummary: string | null;
}): string {
  const loc = `${t.room.building.code} ${t.room.roomNumber}`;
  const dev = t.device ? `${t.device.deviceType.name} — ${t.device.label}` : "No device linked";
  const syms =
    t.symptoms.length > 0
      ? t.symptoms.map((s) => `${s.symptom.code}: ${s.symptom.label}`).join("; ")
      : "None recorded";
  const prior =
    t.rootCause || t.resolutionSummary
      ? `Notes: root cause: ${t.rootCause ?? "—"}; resolution: ${t.resolutionSummary ?? "—"}`
      : "";
  return [
    `Title: ${t.title}`,
    `Status: ${t.status}, priority: ${t.priority}`,
    `Location: ${loc}`,
    `Device: ${dev}`,
    `Symptoms: ${syms}`,
    `Description: ${t.description.slice(0, 1200)}${t.description.length > 1200 ? "…" : ""}`,
    prior,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(request: Request) {
  const viewer = await getCurrentUser();
  if (!viewer || !canMaintainTickets(viewer.role)) {
    return NextResponse.json({ error: "Only staff can use Ask AI." }, { status: 403 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  }
  if (question.length > 4000) {
    return NextResponse.json({ error: "question is too long" }, { status: 400 });
  }

  let ticketSummary: string | undefined;
  const ticketId = typeof body.ticketId === "string" && body.ticketId.length > 0 ? body.ticketId : null;

  if (ticketId) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        room: { include: { building: true } },
        device: { include: { deviceType: true } },
        symptoms: { include: { symptom: true } },
      },
    });
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }
    ticketSummary = summarizeTicket(ticket);
  }

  let diagnosisSummary =
    typeof body.diagnosisSummary === "string" && body.diagnosisSummary.trim().length > 0
      ? body.diagnosisSummary.trim().slice(0, 4000)
      : undefined;

  if (!ticketSummary) {
    diagnosisSummary =
      diagnosisSummary ??
      "No work order linked. Technician is on the diagnosis tools page without ticket/symptom context (general AV/classroom question).";
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "Ask AI is not configured. Set GEMINI_API_KEY on the server (Google AI Studio / Gemini API)." },
      { status: 503 },
    );
  }

  try {
    const answer = await answerTechnicianQuestion(question, {
      ticketSummary,
      // When a ticket is loaded server-side, rely on it; otherwise use on-page symptom/device text.
      diagnosisSummary: ticketSummary ? undefined : diagnosisSummary,
    });
    return NextResponse.json({ answer });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Ask AI failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
