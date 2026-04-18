import { prisma } from "@/lib/prisma";
import { RoomsManager } from "./RoomsManager";

export default async function RoomsPage() {
  const [buildings, rooms, deviceTypes, devices] = await Promise.all([
    prisma.building.findMany({ orderBy: { code: "asc" } }),
    prisma.room.findMany({
      orderBy: [{ building: { code: "asc" } }, { roomNumber: "asc" }],
      include: { building: true, _count: { select: { devices: true, tickets: true } } },
    }),
    prisma.deviceType.findMany({ orderBy: { name: "asc" } }),
    prisma.device.findMany({
      orderBy: [{ room: { roomNumber: "asc" } }, { label: "asc" }],
      include: { deviceType: true, room: { include: { building: { select: { code: true } } } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Rooms & devices</h1>
        <p className="mt-1 text-sm text-white/55">
          Inventory anchors tickets to physical spaces — demo inserts for new rooms and equipment below.
        </p>
      </div>
      <RoomsManager
        buildings={buildings}
        rooms={rooms}
        deviceTypes={deviceTypes}
        devices={devices}
      />
    </div>
  );
}
