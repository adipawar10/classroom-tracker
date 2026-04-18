"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

type Building = { id: string; code: string; name: string };
type Room = { id: string; roomNumber: string; buildingId: string; building: { code: string } };
type DeviceType = { id: string; name: string };

export function FilterBar({
  buildings,
  rooms,
  deviceTypes,
  showMineToggle = false,
  viewMine = false,
}: {
  buildings: Building[];
  rooms: Room[];
  deviceTypes: DeviceType[];
  showMineToggle?: boolean;
  viewMine?: boolean;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [qInput, setQInput] = useState(() => sp.get("q") ?? "");

  useEffect(() => {
    setQInput(sp.get("q") ?? "");
  }, [sp]);

  const current = useMemo(
    () => ({
      status: sp.get("status") ?? "ALL",
      buildingId: sp.get("buildingId") ?? "",
      roomId: sp.get("roomId") ?? "",
      deviceTypeId: sp.get("deviceTypeId") ?? "",
      q: sp.get("q") ?? "",
      dateFrom: sp.get("dateFrom") ?? "",
      dateTo: sp.get("dateTo") ?? "",
      view: sp.get("view") ?? "",
    }),
    [sp],
  );

  const filteredRooms = useMemo(() => {
    if (!current.buildingId) return rooms;
    return rooms.filter((r) => r.buildingId === current.buildingId);
  }, [rooms, current.buildingId]);

  function push(next: Record<string, string>) {
    const params = new URLSearchParams(sp.toString());
    Object.entries(next).forEach(([k, v]) => {
      if (!v) params.delete(k);
      else params.set(k, v);
    });
    startTransition(() => {
      router.push(`/tickets?${params.toString()}`);
    });
  }

  function setViewMine(on: boolean) {
    if (on) push({ view: "mine" });
    else push({ view: "" });
  }

  return (
    <div className="space-y-3">
      {showMineToggle && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setViewMine(true)}
            className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
              viewMine
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-100"
                : "border-white/10 bg-black/20 text-white/65 hover:bg-white/[0.06]"
            }`}
          >
            My assignments
          </button>
          <button
            type="button"
            onClick={() => setViewMine(false)}
            className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
              !viewMine
                ? "border-white/20 bg-white/10 text-white"
                : "border-white/10 bg-black/20 text-white/65 hover:bg-white/[0.06]"
            }`}
          >
            All tickets
          </button>
        </div>
      )}
      <div className="glass flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:flex-wrap sm:items-end">
      <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-xs text-white/50">
        Status
        <select
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={current.status}
          disabled={pending}
          onChange={(e) => push({ status: e.target.value })}
        >
          <option value="ALL">All</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
      </label>
      <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-xs text-white/50">
        Building
        <select
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={current.buildingId}
          disabled={pending}
          onChange={(e) => push({ buildingId: e.target.value, roomId: "" })}
        >
          <option value="">Any</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-xs text-white/50">
        Room
        <select
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={current.roomId}
          disabled={pending}
          onChange={(e) => push({ roomId: e.target.value })}
        >
          <option value="">Any</option>
          {filteredRooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.building.code} {r.roomNumber}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs text-white/50">
        Device type
        <select
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={current.deviceTypeId}
          disabled={pending}
          onChange={(e) => push({ deviceTypeId: e.target.value })}
        >
          <option value="">Any</option>
          {deviceTypes.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-[200px] flex-[2] flex-col gap-1 text-xs text-white/50">
        Search
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-white/30"
            placeholder="Title, description, or id…"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") push({ q: qInput });
            }}
          />
          <button
            type="button"
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10"
            disabled={pending}
            onClick={() => push({ q: qInput })}
          >
            Apply
          </button>
        </div>
      </label>
      <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-xs text-white/50">
        From
        <input
          type="date"
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={current.dateFrom}
          disabled={pending}
          onChange={(e) => push({ dateFrom: e.target.value })}
        />
      </label>
      <label className="flex min-w-[140px] flex-1 flex-col gap-1 text-xs text-white/50">
        To
        <input
          type="date"
          className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          value={current.dateTo}
          disabled={pending}
          onChange={(e) => push({ dateTo: e.target.value })}
        />
      </label>
    </div>
    </div>
  );
}
