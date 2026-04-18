"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type Building = { id: string; code: string; name: string };
type Room = {
  id: string;
  roomNumber: string;
  floor: number | null;
  capacity: number | null;
  building: Building;
  _count: { devices: number; tickets: number };
};
type DeviceType = { id: string; name: string; category: string };
type Device = {
  id: string;
  label: string;
  model: string | null;
  status: string;
  deviceType: DeviceType;
  room: { id: string; roomNumber: string; building: { code: string } };
};

export function RoomsManager({
  buildings,
  rooms,
  deviceTypes,
  devices,
}: {
  buildings: Building[];
  rooms: Room[];
  deviceTypes: DeviceType[];
  devices: Device[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newRoom, setNewRoom] = useState({ buildingId: "", roomNumber: "", floor: "", capacity: "" });
  const [newDevice, setNewDevice] = useState({
    roomId: "",
    deviceTypeId: "",
    label: "",
    model: "",
    serialNumber: "",
  });

  const roomsByBuilding = useMemo(() => {
    const m = new Map<string, Room[]>();
    for (const r of rooms) {
      const k = r.building.code;
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(r);
    }
    return m;
  }, [rooms]);

  async function addRoom(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buildingId: newRoom.buildingId,
          roomNumber: newRoom.roomNumber,
          floor: newRoom.floor ? Number(newRoom.floor) : null,
          capacity: newRoom.capacity ? Number(newRoom.capacity) : null,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      setMsg("Room inserted.");
      setNewRoom({ buildingId: "", roomNumber: "", floor: "", capacity: "" });
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  async function addDevice(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: newDevice.roomId,
          deviceTypeId: newDevice.deviceTypeId,
          label: newDevice.label,
          model: newDevice.model || null,
          serialNumber: newDevice.serialNumber || null,
          status: "OPERATIONAL",
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      setMsg("Device inserted.");
      setNewDevice({ roomId: "", deviceTypeId: "", label: "", model: "", serialNumber: "" });
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {Array.from(roomsByBuilding.entries()).map(([code, list]) => (
          <div key={code} className="glass rounded-2xl p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {code}{" "}
                <span className="text-sm font-normal text-white/45">
                  {list[0]?.building.name}
                </span>
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              {list.map((r) => (
                <div key={r.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium">
                      Room {r.roomNumber}
                      {r.floor != null && <span className="text-white/45"> · floor {r.floor}</span>}
                    </div>
                    <div className="text-xs text-white/45">
                      {r._count.devices} devices · {r._count.tickets} tickets
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    {devices
                      .filter((d) => d.room.id === r.id)
                      .map((d) => (
                        <div
                          key={d.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-2 text-sm"
                        >
                          <div>
                            <span className="text-white/80">{d.deviceType.name}</span>
                            <span className="text-white/40"> · {d.label}</span>
                          </div>
                          <span className="text-xs text-white/40">{d.status}</span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {msg && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-100">
            {msg}
          </div>
        )}
        <form onSubmit={addRoom} className="glass space-y-3 rounded-2xl p-5">
          <h3 className="text-sm font-semibold">Insert room</h3>
          <label className="flex flex-col gap-1 text-xs text-white/50">
            Building
            <select
              required
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              value={newRoom.buildingId}
              onChange={(e) => setNewRoom((s) => ({ ...s, buildingId: e.target.value }))}
            >
              <option value="">Select…</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-white/50">
            Room number
            <input
              required
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              value={newRoom.roomNumber}
              onChange={(e) => setNewRoom((s) => ({ ...s, roomNumber: e.target.value }))}
              placeholder="e.g. 410"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-xs text-white/50">
              Floor
              <input
                className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                value={newRoom.floor}
                onChange={(e) => setNewRoom((s) => ({ ...s, floor: e.target.value }))}
                placeholder="optional"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-white/50">
              Capacity
              <input
                className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
                value={newRoom.capacity}
                onChange={(e) => setNewRoom((s) => ({ ...s, capacity: e.target.value }))}
                placeholder="optional"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-white/10 py-2.5 text-sm font-medium hover:bg-white/15 disabled:opacity-50"
          >
            Insert room
          </button>
        </form>

        <form onSubmit={addDevice} className="glass space-y-3 rounded-2xl p-5">
          <h3 className="text-sm font-semibold">Insert device</h3>
          <label className="flex flex-col gap-1 text-xs text-white/50">
            Room
            <select
              required
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              value={newDevice.roomId}
              onChange={(e) => setNewDevice((s) => ({ ...s, roomId: e.target.value }))}
            >
              <option value="">Select…</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.building.code} {r.roomNumber}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-white/50">
            Device type
            <select
              required
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              value={newDevice.deviceTypeId}
              onChange={(e) => setNewDevice((s) => ({ ...s, deviceTypeId: e.target.value }))}
            >
              <option value="">Select…</option>
              {deviceTypes.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-white/50">
            Label
            <input
              required
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              value={newDevice.label}
              onChange={(e) => setNewDevice((s) => ({ ...s, label: e.target.value }))}
              placeholder="e.g. Front projector"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-white/50">
            Model (optional)
            <input
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              value={newDevice.model}
              onChange={(e) => setNewDevice((s) => ({ ...s, model: e.target.value }))}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-white/50">
            Serial (optional)
            <input
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              value={newDevice.serialNumber}
              onChange={(e) => setNewDevice((s) => ({ ...s, serialNumber: e.target.value }))}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
          >
            Insert device
          </button>
        </form>
      </div>
    </div>
  );
}
