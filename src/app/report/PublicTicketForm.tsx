"use client";

import { useEffect, useMemo, useState } from "react";

type Room = { id: string; roomNumber: string; building: { code: string; name: string } };
type Symptom = { id: string; code: string; label: string };
type Device = { id: string; label: string; deviceType: { name: string } };

export function PublicTicketForm() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [roomId, setRoomId] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [submitterName, setSubmitterName] = useState("");
  const [submitterEmail, setSubmitterEmail] = useState("");
  const [picked, setPicked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    Promise.all([
      fetch("/api/public/rooms").then((r) => r.json()),
      fetch("/api/public/symptoms").then((r) => r.json()),
    ]).then(([rm, sy]) => {
      setRooms(rm);
      setSymptoms(sy);
    });
  }, []);

  useEffect(() => {
    if (!roomId) {
      setDevices([]);
      setDeviceId("");
      return;
    }
    fetch(`/api/public/devices?roomId=${encodeURIComponent(roomId)}`)
      .then((r) => r.json())
      .then(setDevices);
  }, [roomId]);

  const symptomIds = useMemo(
    () => Object.entries(picked).filter(([, v]) => v).map(([k]) => k),
    [picked],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setDoneId(null);
    try {
      const res = await fetch("/api/public/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          priority,
          roomId,
          deviceId: deviceId || null,
          submitterName,
          submitterEmail,
          symptomIds,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not submit report");
      setDoneId(data.id);
      setTitle("");
      setDescription("");
      setRoomId("");
      setDeviceId("");
      setSubmitterName("");
      setSubmitterEmail("");
      setPicked({});
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  if (doneId) {
    return (
      <div className="glass max-w-3xl space-y-4 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-emerald-200/90">Report received</h2>
        <p className="text-sm text-white/70">
          Your reference number is <span className="font-mono text-white">{doneId}</span>. AV operations will review
          and assign a technician. Keep this ID for your records.
        </p>
        <button
          type="button"
          onClick={() => setDoneId(null)}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/85 hover:bg-white/10"
        >
          Submit another report
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="glass max-w-3xl space-y-5 rounded-2xl p-6">
      <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/55">
        You do not need an account. Your report enters the queue <strong className="text-white/80">unassigned</strong>{" "}
        until staff routes it to AV maintenance.
      </p>
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Your name
          <input
            required
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={submitterName}
            onChange={(e) => setSubmitterName(e.target.value)}
            placeholder="Full name"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Your email
          <input
            type="email"
            required
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={submitterEmail}
            onChange={(e) => setSubmitterEmail(e.target.value)}
            placeholder="For follow-up if needed"
          />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Title
          <input
            required
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. HDMI from podium not detected"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Priority
          <select
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-xs text-white/50">
        What happened?
        <textarea
          required
          rows={4}
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What equipment misbehaved? What still works?"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Room
          <select
            required
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          >
            <option value="">Select a room…</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.building.code} {r.roomNumber} — {r.building.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Device (optional)
          <select
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            disabled={!roomId}
          >
            <option value="">Unspecified / whole room</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.deviceType.name} — {d.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <div className="text-xs text-white/50">Symptoms (optional — helps triage)</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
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
              </span>
            </label>
          ))}
        </div>
      </div>
      <button
        type="submit"
        disabled={loading}
        className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
      >
        {loading ? "Submitting…" : "Submit report"}
      </button>
    </form>
  );
}
