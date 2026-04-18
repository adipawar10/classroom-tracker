"use client";

import { Badge } from "@/components/Badge";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

type UserRow = { id: string; name: string; role: string };
type Me = { id: string; name: string; role: string } | null;

type TicketFull = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  rootCause: string | null;
  resolutionSummary: string | null;
  submitterName: string | null;
  submitterEmail: string | null;
  createdAt: string;
  closedAt: string | null;
  room: { roomNumber: string; building: { code: string; name: string } };
  device: null | { label: string; deviceType: { name: string } };
  reporter: { name: string; email: string };
  assignee: null | { id: string; name: string; email: string };
  symptoms: { symptom: { code: string; label: string } }[];
  workLogs: {
    id: string;
    note: string;
    hoursWorked: number;
    createdAt: string;
    author: { name: string };
  }[];
};

export function TicketDetail({ ticket }: { ticket: TicketFull }) {
  const router = useRouter();
  const [me, setMe] = useState<Me>(null);
  const [assignees, setAssignees] = useState<UserRow[] | null>(null);
  const [maintAuthors, setMaintAuthors] = useState<UserRow[] | null>(null);

  const [status, setStatus] = useState(ticket.status);
  const [assigneeId, setAssigneeId] = useState(ticket.assignee?.id ?? "");
  const [rootCause, setRootCause] = useState(ticket.rootCause ?? "");
  const [resolution, setResolution] = useState(ticket.resolutionSummary ?? "");
  const [logNote, setLogNote] = useState("");
  const [logHours, setLogHours] = useState("0.5");
  const [logAuthor, setLogAuthor] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isAdmin = me?.role === "ADMIN";
  const isTechnician = me?.role === "TECHNICIAN";
  const canMaintain = isAdmin || isTechnician;

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user));
  }, []);

  async function loadAssignees() {
    if (assignees) return;
    const r = await fetch("/api/users?purpose=assignment");
    if (r.ok) setAssignees(await r.json());
  }

  async function loadMaintAuthors() {
    if (maintAuthors) return;
    const r = await fetch("/api/users?purpose=maintenance");
    if (r.ok) {
      const list = (await r.json()) as UserRow[];
      setMaintAuthors(list);
      if (!logAuthor && list.length === 1) setLogAuthor(list[0].id);
    }
  }

  useEffect(() => {
    if (me?.role === "TECHNICIAN") setLogAuthor(me.id);
  }, [me]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const payload: Record<string, unknown> = {
        status,
        rootCause: rootCause || null,
        resolutionSummary: resolution || null,
      };
      if (isAdmin) payload.assigneeId = assigneeId || null;

      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Update failed");
      setMsg("Saved.");
      router.refresh();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  }

  async function reopen() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reopen: true }),
      });
      if (!res.ok) throw new Error("Reopen failed");
      setStatus("OPEN");
      setMsg("Ticket reopened.");
      router.refresh();
    } catch {
      setMsg("Could not reopen.");
    } finally {
      setBusy(false);
    }
  }

  async function addLog() {
    const author = isTechnician && me ? me.id : logAuthor;
    if (!author || !logNote.trim()) {
      setMsg("Select author and enter a work note.");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorId: author,
          note: logNote,
          hoursWorked: Number(logHours || 0),
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Log failed");
      setLogNote("");
      setMsg("Work log added.");
      router.refresh();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Could not add work log.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this ticket permanently?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, { method: "DELETE" });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(j.error || "Delete failed");
        return;
      }
      router.push("/tickets");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const reporterIsPortal = ticket.reporter.email === "portal@reports.local";

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="glass rounded-2xl p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge kind={ticket.status as "OPEN"}>{ticket.status.replaceAll("_", " ")}</Badge>
            <Badge kind={ticket.priority as "LOW"}>{ticket.priority}</Badge>
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">{ticket.title}</h1>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-white/70">{ticket.description}</p>
          <div className="mt-5 grid gap-2 text-sm text-white/60">
            <div>
              <span className="text-white/40">Location: </span>
              {ticket.room.building.code} {ticket.room.roomNumber} · {ticket.room.building.name}
            </div>
            {ticket.device && (
              <div>
                <span className="text-white/40">Device: </span>
                {ticket.device.deviceType.name} — {ticket.device.label}
              </div>
            )}
            {ticket.submitterEmail && (
              <div>
                <span className="text-white/40">Submitted by: </span>
                {ticket.submitterName} ({ticket.submitterEmail})
              </div>
            )}
            <div>
              <span className="text-white/40">Report record: </span>
              {reporterIsPortal ? "Public web form" : ticket.reporter.name}
              {!reporterIsPortal && ` · ${ticket.reporter.email}`}
            </div>
            <div>
              <span className="text-white/40">Assigned to: </span>
              {ticket.assignee ? ticket.assignee.name : <span className="text-amber-200/90">Awaiting assignment</span>}
            </div>
            <div className="text-xs text-white/40">Opened {new Date(ticket.createdAt).toLocaleString()}</div>
          </div>
          {ticket.symptoms.length > 0 && (
            <div className="mt-5">
              <div className="text-xs font-medium uppercase tracking-wide text-white/40">Symptoms</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {ticket.symptoms.map((s) => (
                  <span key={s.symptom.code} className="rounded-lg bg-white/5 px-2 py-1 text-xs text-white/75">
                    <span className="font-mono text-emerald-200/90">{s.symptom.code}</span>
                    <span className="ml-2">{s.symptom.label}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {canMaintain && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/diagnosis?ticketId=${ticket.id}`}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-100 transition hover:bg-emerald-500/20"
              >
                <Sparkles className="h-4 w-4" />
                Run auto-diagnosis for this ticket
              </Link>
              <Link
                href={`/diagnosis?ticketId=${ticket.id}#ask-ai`}
                className="inline-flex items-center gap-2 rounded-xl border border-violet-400/35 bg-violet-500/10 px-4 py-2.5 text-sm font-medium text-violet-100 transition hover:bg-violet-500/20"
              >
                Ask AI
              </Link>
              <p className="w-full text-xs text-white/40">
                Auto-diagnosis ranks past tickets; Ask AI returns a short suggested fix or checklist from the same
                context.
              </p>
            </div>
          )}
        </div>

        <div className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold">Work logs</h2>
          <p className="mt-1 text-xs text-white/45">Complete history for this ticket.</p>
          <div className="mt-4 space-y-4">
            {ticket.workLogs.length === 0 && <p className="text-sm text-white/45">No logs yet.</p>}
            {ticket.workLogs.map((w) => (
              <div key={w.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
                <div className="flex flex-wrap justify-between gap-2 text-xs text-white/45">
                  <span>{w.author.name}</span>
                  <span>{new Date(w.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-2 text-sm text-white/80">{w.note}</p>
                <div className="mt-2 text-xs text-white/40">{w.hoursWorked} h logged</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {msg && (
          <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-emerald-100/90">{msg}</p>
        )}
        {isAdmin && (
          <div className="glass rounded-2xl p-5">
            <h2 className="text-sm font-semibold">Assignment</h2>
            <p className="mt-1 text-xs text-white/45">Assign a technician to this ticket.</p>
            <label className="mt-3 flex flex-col gap-1 text-xs text-white/50">
              Assign to
              <select
                className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                onFocus={() => void loadAssignees()}
              >
                <option value="">Unassigned</option>
                {(assignees ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => void save()}
              className="mt-3 w-full rounded-xl bg-white/10 py-2 text-sm font-medium hover:bg-white/15 disabled:opacity-50"
            >
              Save assignment
            </button>
          </div>
        )}

        {canMaintain && (
          <div className="glass rounded-2xl p-5">
            <h2 className="text-sm font-semibold">Maintenance</h2>
            <p className="mt-1 text-xs text-white/45">Status and resolution (assignment is admin-only).</p>
            <div className="mt-4 space-y-3 text-sm">
              <label className="flex flex-col gap-1 text-xs text-white/50">
                Status
                <select
                  className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs text-white/50">
                Root cause
                <textarea
                  rows={3}
                  className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  placeholder="What actually failed?"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-white/50">
                Resolution summary
                <textarea
                  rows={3}
                  className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  placeholder="How was it fixed?"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void save()}
                  className="rounded-xl bg-white/10 px-4 py-2 text-sm font-medium hover:bg-white/15 disabled:opacity-50"
                >
                  Save maintenance fields
                </button>
                {(status === "CLOSED" || status === "RESOLVED") && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void reopen()}
                    className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white/80 hover:bg-white/5"
                  >
                    Reopen
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void remove()}
                    className="rounded-xl border border-rose-500/30 px-4 py-2 text-sm text-rose-200 hover:bg-rose-500/10"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {canMaintain && (
          <div className="glass rounded-2xl p-5">
            <h2 className="text-sm font-semibold">Add work log</h2>
            <p className="mt-1 text-xs text-white/45">
              {isTechnician ? "Logs post under your account." : "You can log on behalf of maintenance staff."}
            </p>
            <div className="mt-4 space-y-3 text-sm">
              {!isTechnician && (
                <label className="flex flex-col gap-1 text-xs text-white/50">
                  Author
                  <select
                    className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                    value={logAuthor}
                    onChange={(e) => setLogAuthor(e.target.value)}
                    onFocus={() => void loadMaintAuthors()}
                  >
                    <option value="">Select…</option>
                    {(maintAuthors ?? []).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="flex flex-col gap-1 text-xs text-white/50">
                Hours
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  value={logHours}
                  onChange={(e) => setLogHours(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-white/50">
                Note
                <textarea
                  rows={3}
                  className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="What was tested / replaced / configured?"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => void addLog()}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
              >
                Add log
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
