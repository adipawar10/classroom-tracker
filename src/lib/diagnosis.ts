import { prisma } from "@/lib/prisma";

export type DiagnosisRecommendation = {
  ticketId: string;
  title: string;
  closedAt: Date | null;
  score: number;
  overlapCount: number;
  symptomMatchRatio: number;
  rootCause: string | null;
  resolutionSummary: string | null;
  deviceLabel: string | null;
  roomLabel: string;
  matchedSymptomCodes: string[];
};

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const uni = a.size + b.size - inter;
  return uni === 0 ? 0 : inter / uni;
}

/**
 * Ranks historical resolved tickets by symptom overlap (Jaccard) with optional device-type boost.
 * Serves the Auto-Diagnosis advanced function for technician decision support.
 */
export async function recommendForSymptoms(
  symptomIds: string[],
  options?: { deviceId?: string | null; excludeTicketId?: string | null },
): Promise<DiagnosisRecommendation[]> {
  if (symptomIds.length === 0) return [];

  let deviceTypeId: string | null = null;
  if (options?.deviceId) {
    const dev = await prisma.device.findUnique({
      where: { id: options.deviceId },
      select: { deviceTypeId: true },
    });
    deviceTypeId = dev?.deviceTypeId ?? null;
  }

  const historical = await prisma.ticket.findMany({
    where: {
      status: { in: ["CLOSED", "RESOLVED"] },
      OR: [{ rootCause: { not: null } }, { resolutionSummary: { not: null } }],
      symptoms: { some: { symptomId: { in: symptomIds } } },
    },
    include: {
      symptoms: { include: { symptom: true } },
      device: { include: { deviceType: true } },
      room: { include: { building: true } },
    },
  });

  const selected = new Set(symptomIds);
  const rows: DiagnosisRecommendation[] = [];

  for (const t of historical) {
    if (options?.excludeTicketId && t.id === options.excludeTicketId) continue;
    const tIds = new Set(t.symptoms.map((s) => s.symptomId));
    const overlap = [...selected].filter((id) => tIds.has(id)).length;
    if (overlap === 0) continue;

    const j = jaccard(selected, tIds);
    const deviceBoost =
      deviceTypeId && t.device?.deviceTypeId === deviceTypeId ? 0.08 : 0;
    const recencyBoost = t.closedAt
      ? Math.min(0.05, 15 / (Date.now() - t.closedAt.getTime() + 86400000))
      : 0;
    const score = Math.min(1, j + deviceBoost + recencyBoost);

    const matchedSymptomCodes = t.symptoms
      .filter((s) => selected.has(s.symptomId))
      .map((s) => s.symptom.code);

    rows.push({
      ticketId: t.id,
      title: t.title,
      closedAt: t.closedAt,
      score,
      overlapCount: overlap,
      symptomMatchRatio: j,
      rootCause: t.rootCause,
      resolutionSummary: t.resolutionSummary,
      deviceLabel: t.device?.label ?? null,
      roomLabel: `${t.room.building.code} ${t.room.roomNumber}`,
      matchedSymptomCodes,
    });
  }

  rows.sort((a, b) => b.score - a.score || (b.overlapCount - a.overlapCount));
  const seen = new Set<string>();
  const deduped: DiagnosisRecommendation[] = [];
  for (const r of rows) {
    if (seen.has(r.ticketId)) continue;
    seen.add(r.ticketId);
    deduped.push(r);
    if (deduped.length >= 12) break;
  }
  return deduped;
}
