"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type User = { id: string; name: string; role: string };
type Room = { id: string; roomNumber: string; building: { code: string; name: string } };
type Symptom = { id: string; code: string; label: string };
type Device = { id: string; label: string; deviceType: { name: string } };
type Me = { id: string; name: string; role: string } | null;

export function NewTicketForm() {
  const router = useRouter();
  const [me, setMe] = useState<Me>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [roomId, setRoomId] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [reporterId, setReporterId] = useState("");
  const [picked, setPicked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user));
  }, []);

  useEffect(() => {
    Promise.all([
      fetch("/api/users?purpose=internal-directory").then((r) => r.json()),
      fetch("/api/rooms").then((r) => r.json()),
      fetch("/api/symptoms").then((r) => r.json()),
    ]).then(([list, rm, sy]) => {
      if (Array.isArray(list)) setUsers(list);
      setRooms(rm);
      setSymptoms(sy);
    });
  }, []);

  useEffect(() => {
    if (!me) return;
    setReporterId(me.id);
  }, [me]);

  useEffect(() => {
    if (!roomId) {
      setDevices([]);
      setDeviceId("");
      return;
    }
    fetch(`/api/devices?roomId=${encodeURIComponent(roomId)}`)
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
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          priority,
          roomId,
          deviceId: deviceId || null,
          reporterId,
          symptomIds,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Failed to create ticket");
      }
      const ticket = await res.json();
      router.push(`/tickets/${ticket.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="glass max-w-3xl space-y-5 rounded-2xl p-6">
      <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/55">
        Internal ticket: assignment stays with administrators. New tickets are created{" "}
        <strong className="text-white/80">unassigned</strong> until an admin routes them.
      </p>
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
          {error}
        </div>
      )}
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
        Description
        <textarea
          required
          rows={4}
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What happened? What sources work vs fail?"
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
      <label className="flex flex-col gap-1 text-xs text-white/50">
        Reported by
        <select
          required
          className="max-w-xl rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={reporterId}
          onChange={(e) => setReporterId(e.target.value)}
        >
          <option value="">Select user…</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.role})
            </option>
          ))}
        </select>
        <span className="text-[11px] text-white/40">Defaults to you — change if filing on behalf of someone else.</span>
      </label>
      <div>
        <div className="text-xs text-white/50">Symptoms (for auto-diagnosis)</div>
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
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
        >
          {loading ? "Saving…" : "Create ticket"}
        </button>
      </div>
    </form>
  );
}
