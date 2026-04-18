"use client";

import { useEffect, useMemo, useState } from "react";

type Q = { id: string; title: string; description: string };

export function ExplorerClient({ initialQueries }: { initialQueries: Q[] }) {
  const [active, setActive] = useState<string>(initialQueries[0]?.id ?? "join_tickets");
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [meta, setMeta] = useState<{ title: string; description: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(id: string) {
    setLoading(true);
    setError(null);
    setRows(null);
    setMeta(null);
    try {
      const res = await fetch(`/api/explorer?id=${encodeURIComponent(id)}`);
      const data = (await res.json()) as {
        meta?: { title: string; description: string };
        rows?: Record<string, unknown>[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? `Request failed (${res.status})`);
        return;
      }
      if (!data.meta || !Array.isArray(data.rows)) {
        setError("Unexpected response from server.");
        return;
      }
      setMeta(data.meta);
      setRows(data.rows);
    } catch {
      setError("Could not run query.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQueries[0]?.id) void run(initialQueries[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial demo load only
  }, []);

  const columns = useMemo(() => {
    if (!rows || rows.length === 0) return [];
    return Object.keys(rows[0]);
  }, [rows]);

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="glass space-y-2 rounded-2xl p-4 lg:col-span-2">
        <h2 className="px-1 text-sm font-semibold">Report library</h2>
        <div className="space-y-2">
          {initialQueries.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setActive(q.id);
                void run(q.id);
              }}
              className={`w-full rounded-xl border px-3 py-3 text-left text-sm transition ${
                active === q.id
                  ? "border-emerald-400/40 bg-emerald-500/10 text-white"
                  : "border-white/10 bg-black/20 text-white/75 hover:bg-white/[0.04]"
              }`}
            >
              <div className="font-medium">{q.title}</div>
              <div className="mt-1 text-xs text-white/45">{q.description}</div>
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => run(active)}
          className="mt-2 w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40"
        >
          {loading ? "Running…" : "Run selected query"}
        </button>
        {error && <p className="px-1 text-xs text-rose-200/90">{error}</p>}
      </div>

      <div className="glass min-h-[320px] overflow-hidden rounded-2xl lg:col-span-3">
        {meta && (
          <div className="border-b border-white/10 bg-white/[0.03] px-4 py-3">
            <div className="text-sm font-semibold">{meta.title}</div>
            <div className="mt-1 text-xs text-white/50">{meta.description}</div>
          </div>
        )}
        <div className="overflow-x-auto">
          {!rows && !loading && (
            <div className="px-4 py-10 text-sm text-white/45">Select a report and run, or click a card to load.</div>
          )}
          {loading && <div className="px-4 py-10 text-sm text-white/55">Executing SQL…</div>}
          {rows && rows.length === 0 && (
            <div className="px-4 py-10 text-sm text-white/55">No rows returned.</div>
          )}
          {rows && rows.length > 0 && (
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-white/10 bg-black/30 text-[10px] uppercase tracking-wide text-white/45">
                <tr>
                  {columns.map((c) => (
                    <th key={c} className="px-3 py-2 font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((row, i) => (
                  <tr key={i} className="hover:bg-white/[0.02]">
                    {columns.map((c) => (
                      <td key={c} className="px-3 py-2 text-white/75">
                        {formatCell(row[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function formatCell(v: unknown) {
  if (v == null) return "—";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}
