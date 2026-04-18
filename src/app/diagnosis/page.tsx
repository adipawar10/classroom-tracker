import { DiagnosisClient } from "./DiagnosisClient";

export default async function DiagnosisPage({
  searchParams,
}: {
  searchParams: Promise<{ ticketId?: string }>;
}) {
  const sp = await searchParams;
  const ticketId = typeof sp.ticketId === "string" && sp.ticketId.length > 0 ? sp.ticketId : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Auto-diagnosis &amp; Ask AI</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-white/55">
          Match against past tickets from symptoms and device, and use{" "}
          <span className="text-white/75">Ask AI</span> for short troubleshooting ideas when you have a specific
          question. AI answers use your ticket or current symptom/device selection as context when available.
          {ticketId
            ? " When opened from a ticket, symptoms and device are filled in from that work order and the current ticket is excluded from historical matches."
            : null}
        </p>
      </div>
      <DiagnosisClient initialTicketId={ticketId} />
    </div>
  );
}
