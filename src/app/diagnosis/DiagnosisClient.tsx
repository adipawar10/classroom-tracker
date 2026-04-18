"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Bot } from "lucide-react";

type Symptom = { id: string; code: string; label: string; description: string | null };
type Device = { id: string; label: string; deviceType: { name: string }; room: { building: { code: string }; roomNumber: string } };

type Rec = {
  ticketId: string;
  title: string;
  score: number;
  overlapCount: number;
  symptomMatchRatio: number;
  rootCause: string | null;
  resolutionSummary: string | null;
  deviceLabel: string | null;
  roomLabel: string;
  matchedSymptomCodes: string[];
  closedAt: string | null;
};

type TicketPayload = {
  id: string;
  title: string;
  deviceId: string | null;
  symptoms: { symptomId: string }[];
};

export function DiagnosisClient({ initialTicketId }: { initialTicketId: string | null }) {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [deviceId, setDeviceId] = useState("");
  const [excludeTicketId, setExcludeTicketId] = useState<string | null>(null);
  const [ticketContext, setTicketContext] = useState<{ id: string; title: string } | null>(null);
  const [ticketLoadError, setTicketLoadError] = useState<string | null>(null);
  const [loadingTicket, setLoadingTicket] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recs, setRecs] = useState<Rec[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/symptoms").then((r) => r.json()),
      fetch("/api/devices").then((r) => r.json()),
    ]).then(([sy, dev]) => {
      setSymptoms(sy);
      setDevices(dev);
    });
  }, []);

  const runInternal = useCallback(async (symptomIds: string[], devId: string | null, excludeId: string | null) => {
    if (symptomIds.length === 0) return;
    setLoading(true);
    setError(null);
    setRecs(null);
    try {
      const res = await fetch("/api/diagnosis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symptomIds,
          deviceId: devId,
          excludeTicketId: excludeId,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(typeof j.error === "string" ? j.error : "Request failed");
      }
      const data = await res.json();
      setRecs(data.recommendations);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialTicketId) return;
    setLoadingTicket(true);
    setTicketLoadError(null);
    fetch(`/api/tickets/${initialTicketId}`)
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          throw new Error(typeof j.error === "string" ? j.error : "Could not load ticket");
        }
        return r.json() as Promise<TicketPayload>;
      })
      .then((t) => {
        setTicketContext({ id: t.id, title: t.title });
        setExcludeTicketId(t.id);
        const nextPicked: Record<string, boolean> = {};
        for (const s of t.symptoms) {
          nextPicked[s.symptomId] = true;
        }
        setPicked(nextPicked);
        setDeviceId(t.deviceId ?? "");
        const symptomIds = t.symptoms.map((x) => x.symptomId);
        if (symptomIds.length > 0) {
          void runInternal(symptomIds, t.deviceId ?? null, t.id);
        }
      })
      .catch((e: unknown) => {
        setTicketLoadError(e instanceof Error ? e.message : "Could not load ticket");
      })
      .finally(() => setLoadingTicket(false));
  }, [initialTicketId, runInternal]);

  const ids = useMemo(
    () => Object.entries(picked).filter(([, v]) => v).map(([k]) => k),
    [picked],
  );

  async function run() {
    await runInternal(ids, deviceId || null, excludeTicketId);
  }

  const diagnosisSummaryForAi = useMemo(() => {
    const symList = symptoms.filter((s) => picked[s.id]).map((s) => `${s.code}: ${s.label}`);
    const dev = devices.find((d) => d.id === deviceId);
    const parts: string[] = [];
    if (symList.length) parts.push(`Selected symptoms: ${symList.join("; ")}`);
    if (dev) {
      parts.push(
        `Selected device: ${dev.room.building.code} ${dev.room.roomNumber} · ${dev.deviceType.name} — ${dev.label}`,
      );
    }
    if (ticketContext) parts.push(`Work order: ${ticketContext.title} (${ticketContext.id})`);
    return parts.join("\n");
  }, [symptoms, picked, deviceId, devices, ticketContext]);

  async function askAi() {
    const q = aiQuestion.trim();
    if (!q) return;
    setAiLoading(true);
    setAiError(null);
    setAiAnswer(null);
    try {
      const res = await fetch("/api/ask-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          ticketId: initialTicketId ?? excludeTicketId ?? null,
          diagnosisSummary: diagnosisSummaryForAi || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "Ask AI failed");
      }
      if (typeof data.answer !== "string") throw new Error("Invalid response");
      setAiAnswer(data.answer);
    } catch (e: unknown) {
      setAiError(e instanceof Error ? e.message : "Ask AI failed");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-6">
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="glass space-y-4 rounded-2xl p-5 lg:col-span-2">
        {initialTicketId && (
          <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/70">
            {loadingTicket && <p className="text-white/50">Loading ticket…</p>}
            {ticketLoadError && <p className="text-rose-200/90">{ticketLoadError}</p>}
            {!loadingTicket && ticketContext && (
              <p>
                Context:{" "}
                <Link href={`/tickets/${ticketContext.id}`} className="font-medium text-emerald-200/90 hover:text-emerald-100">
                  {ticketContext.title}
                </Link>
                . Symptoms and device below come from this ticket when available.
              </p>
            )}
          </div>
        )}
        <div>
          <h2 className="text-sm font-semibold">Symptoms</h2>
          <p className="mt-1 text-xs text-white/45">Check everything that applies — more detail improves match quality.</p>
        </div>
        <div className="space-y-2">
          {symptoms.map((s) => (
            <label
              key={s.id}
              className="flex cursor-pointer items-start gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm hover:bg-white/[0.04]"
            >
              <input
                type="checkbox"
                className="mt-1"
                checked={!!picked[s.id]}
                onChange={(e) => setPicked((p) => ({ ...p, [s.id]: e.target.checked }))}
              />
              <span>
                <span className="font-mono text-xs text-emerald-200/90">{s.code}</span>
                <span className="ml-2 text-white/80">{s.label}</span>
                {s.description && <div className="mt-1 text-xs text-white/40">{s.description}</div>}
              </span>
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Optional: focus device (boosts same device type)
          <select
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
          >
            <option value="">Any / not specified</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.room.building.code} {d.room.roomNumber} · {d.deviceType.name} — {d.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={loading || ids.length === 0}
          onClick={() => void run()}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40"
        >
          {loading ? "Analyzing history…" : "Recommend from past tickets"}
        </button>
        {error && <p className="text-xs text-rose-200/90">{error}</p>}
      </div>

      <div className="glass rounded-2xl p-5 lg:col-span-3">
        <h2 className="text-sm font-semibold">Suggested prior cases</h2>
        <p className="mt-1 text-xs text-white/45">
          Ranked by how closely past tickets match your symptoms, with extra weight for the same device family and
          more recent closures.
        </p>
        {!recs && !loading && (
          <p className="mt-6 text-sm text-white/45">
            {ids.length === 0
              ? "Select at least one symptom, or open auto-diagnosis from a ticket that already has symptoms."
              : "Run the analyzer to see recommendations."}
          </p>
        )}
        {loading && <p className="mt-6 text-sm text-white/55">Scanning resolved tickets…</p>}
        {recs && recs.length === 0 && (
          <p className="mt-6 text-sm text-white/55">
            No closed tickets with overlapping symptoms and documented resolutions yet — try a different symptom mix.
          </p>
        )}
        {recs && recs.length > 0 && (
          <div className="mt-5 space-y-4">
            {recs.map((r) => (
              <div key={r.ticketId} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium text-white/90">{r.title}</div>
                  <div className="text-xs text-emerald-200/90">
                    score {(r.score * 100).toFixed(1)} · overlap {r.overlapCount} · similarity{" "}
                    {(r.symptomMatchRatio * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="mt-2 text-xs text-white/45">
                  {r.roomLabel}
                  {r.deviceLabel ? ` · ${r.deviceLabel}` : ""}
                  {r.closedAt ? ` · closed ${new Date(r.closedAt).toLocaleDateString()}` : ""}
                </div>
                {r.matchedSymptomCodes.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {r.matchedSymptomCodes.map((c) => (
                      <span key={c} className="rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200/90">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
                {r.rootCause && (
                  <div className="mt-3 text-sm">
                    <span className="text-white/40">Likely root cause: </span>
                    <span className="text-white/80">{r.rootCause}</span>
                  </div>
                )}
                {r.resolutionSummary && (
                  <div className="mt-2 text-sm">
                    <span className="text-white/40">What worked before: </span>
                    <span className="text-white/80">{r.resolutionSummary}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

      <section id="ask-ai" className="glass scroll-mt-24 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-200">
            <Bot className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-white">Ask AI</h2>
            <p className="mt-1 text-xs text-white/45">
              Short, practical suggestions for fixes and checks. Uses this page’s ticket (if any) plus the symptoms and
              device you selected above. Not a substitute for vendor manuals or site safety rules.
            </p>
          </div>
        </div>
        <label className="mt-4 flex flex-col gap-1 text-xs text-white/50">
          Your question
          <textarea
            rows={3}
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-white/30"
            placeholder="e.g. Projector shows “searching for signal” on HDMI 1 — what should I try first?"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={aiLoading || !aiQuestion.trim()}
          onClick={() => void askAi()}
          className="mt-3 rounded-xl bg-violet-500/90 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/10 hover:bg-violet-500 disabled:opacity-40"
        >
          {aiLoading ? "Thinking…" : "Get short answer"}
        </button>
        {aiError && <p className="mt-3 text-xs text-rose-200/90">{aiError}</p>}
        {aiAnswer && (
          <div className="mt-4 rounded-xl border border-white/10 bg-black/25 p-4 text-sm leading-relaxed text-white/85 whitespace-pre-wrap">
            {aiAnswer}
          </div>
        )}
      </section>
    </div>
  );
}
