"use client";

import { useEffect, useState } from "react";

type Row = { id: string; email: string; name: string; role: string; createdAt: string };

export function UsersManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function load() {
    const r = await fetch("/api/admin/users");
    if (r.ok) setRows(await r.json());
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed");
      setMsg("Technician account created. They can sign in with that email and password.");
      setName("");
      setEmail("");
      setPassword("");
      await load();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form onSubmit={create} className="glass space-y-3 rounded-2xl p-6">
        <h2 className="text-sm font-semibold">Create technician account</h2>
        <p className="text-xs text-white/45">New technicians can sign in immediately with the password you set.</p>
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Full name
          <input
            required
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Work email
          <input
            type="email"
            required
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-white/50">
          Initial password (min 8 characters)
          <input
            type="password"
            required
            minLength={8}
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {msg && <p className="text-xs text-emerald-200/90">{msg}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
        >
          {busy ? "Creating…" : "Create technician"}
        </button>
      </form>

      <div className="glass rounded-2xl p-6">
        <h2 className="text-sm font-semibold">Accounts</h2>
        <p className="mt-1 text-xs text-white/45">Portal-only identities are hidden. Passwords are never shown.</p>
        <ul className="mt-4 divide-y divide-white/10">
          {rows.map((u) => (
            <li key={u.id} className="py-3 text-sm">
              <div className="font-medium text-white/90">{u.name}</div>
              <div className="text-xs text-white/45">{u.email}</div>
              <div className="mt-1 text-[10px] uppercase tracking-wide text-white/35">{u.role}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
