import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function hash(p: string) {
  return bcrypt.hashSync(p, 10);
}

async function main() {
  await prisma.workLog.deleteMany();
  await prisma.ticketSymptom.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.device.deleteMany();
  await prisma.symptom.deleteMany();
  await prisma.room.deleteMany();
  await prisma.building.deleteMany();
  await prisma.deviceType.deleteMany();
  await prisma.user.deleteMany();

  const userSeeds = [
    { email: "admin@campus.edu", name: "Alex Rivera", role: "ADMIN", password: "Admin12345" },
    { email: "tech1@campus.edu", name: "Jordan Kim", role: "TECHNICIAN", password: "Tech12345" },
    { email: "tech2@campus.edu", name: "Sam Patel", role: "TECHNICIAN", password: "Tech12345" },
    { email: "prof.lee@campus.edu", name: "Dr. Min Lee", role: "INSTRUCTOR", password: "" },
    { email: "staff.av@campus.edu", name: "Chris Morgan", role: "STAFF", password: "" },
    { email: "student.help@campus.edu", name: "Taylor Brooks", role: "STUDENT", password: "" },
    {
      email: "portal@reports.local",
      name: "Public web reports",
      role: "PORTAL",
      password: "__unused__",
    },
  ];

  for (const u of userSeeds) {
    await prisma.user.create({
      data: {
        email: u.email,
        name: u.name,
        role: u.role,
        passwordHash: u.password ? hash(u.password) : hash(`nologin-${u.email}-${Math.random()}`),
      },
    });
  }

  const getUser = async (email: string) => {
    const u = await prisma.user.findUnique({ where: { email } });
    if (!u) throw new Error(`Missing user ${email}`);
    return u;
  };

  const admin = await getUser("admin@campus.edu");
  const tech1 = await getUser("tech1@campus.edu");
  const tech2 = await getUser("tech2@campus.edu");
  const prof = await getUser("prof.lee@campus.edu");
  const staff = await getUser("staff.av@campus.edu");
  const student = await getUser("student.help@campus.edu");
  void student;

  const eng = await prisma.building.create({
    data: { name: "Engineering Hall", code: "ENG", address: "100 Tech Way" },
  });
  const lib = await prisma.building.create({
    data: { name: "University Library", code: "LIB", address: "200 Quad Dr" },
  });
  const sci = await prisma.building.create({
    data: { name: "Science Center", code: "SCI", address: "50 Lab Ln" },
  });

  const dtProjector = await prisma.deviceType.create({
    data: { name: "Ceiling Projector", category: "DISPLAY" },
  });
  const dtPC = await prisma.deviceType.create({
    data: { name: "Instructor PC", category: "COMPUTING" },
  });
  const dtDocCam = await prisma.deviceType.create({
    data: { name: "Document Camera", category: "DISPLAY" },
  });
  const dtSpeakers = await prisma.deviceType.create({
    data: { name: "Room Speakers", category: "AUDIO" },
  });
  const dtMic = await prisma.deviceType.create({
    data: { name: "Wireless Microphone", category: "AUDIO" },
  });
  const dtTouch = await prisma.deviceType.create({
    data: { name: "Control Touch Panel", category: "CONTROL" },
  });

  const symptomRows = [
    {
      code: "NO_PC_HDMI",
      label: "No image from instructor PC on projector",
      description: "HDMI/display path from podium PC fails",
      deviceTypeId: dtPC.id,
    },
    {
      code: "DOC_CAM_OK",
      label: "Document camera picture is fine",
      description: "Alternate video source works",
      deviceTypeId: dtDocCam.id,
    },
    {
      code: "PROJ_NO_IMAGE",
      label: "Projector shows no image from any source",
      description: "Blank screen regardless of input",
      deviceTypeId: dtProjector.id,
    },
    {
      code: "PROJ_FLICKER",
      label: "Projector image flickers or cuts out",
      description: "Intermittent lamp or signal",
      deviceTypeId: dtProjector.id,
    },
    {
      code: "AUDIO_HUM",
      label: "Loud hum or buzz in room audio",
      description: "Ground loop or bad cable",
      deviceTypeId: dtSpeakers.id,
    },
    {
      code: "NO_ROOM_AUDIO",
      label: "No sound from room speakers",
      description: "Silent playback",
      deviceTypeId: dtSpeakers.id,
    },
    {
      code: "MIC_DROPS",
      label: "Wireless microphone drops or static",
      description: "RF or battery issue",
      deviceTypeId: dtMic.id,
    },
    {
      code: "TOUCH_FREEZE",
      label: "Touch panel frozen or unresponsive",
      description: "Cannot change inputs or volume",
      deviceTypeId: dtTouch.id,
    },
    {
      code: "PC_LOGIN_FAIL",
      label: "Instructor PC will not log in",
      description: "Domain or profile issue",
      deviceTypeId: dtPC.id,
    },
    {
      code: "PROJ_COLOR_WASHED",
      label: "Colors look washed out or tinted",
      description: "Lamp aging or settings",
      deviceTypeId: dtProjector.id,
    },
  ];

  for (const s of symptomRows) {
    await prisma.symptom.create({ data: s });
  }

  const symptoms = await prisma.symptom.findMany();

  const sym = (code: string) => symptoms.find((x) => x.code === code)!;

  const roomsData = [
    { building: eng, num: "101", floor: 1, cap: 48 },
    { building: eng, num: "204", floor: 2, cap: 60 },
    { building: eng, num: "305", floor: 3, cap: 40 },
    { building: lib, num: "L201", floor: 2, cap: 32 },
    { building: lib, num: "L105", floor: 1, cap: 24 },
    { building: sci, num: "S110", floor: 1, cap: 72 },
    { building: sci, num: "S220", floor: 2, cap: 48 },
  ];

  const rooms: Awaited<ReturnType<typeof prisma.room.create>>[] = [];
  for (const r of roomsData) {
    rooms.push(
      await prisma.room.create({
        data: {
          buildingId: r.building.id,
          roomNumber: r.num,
          floor: r.floor,
          capacity: r.cap,
          notes: "Standard active-learning classroom AV",
        },
      }),
    );
  }

  const mkDevice = async (
    roomIdx: number,
    typeId: string,
    label: string,
    model: string,
  ) =>
    prisma.device.create({
      data: {
        roomId: rooms[roomIdx].id,
        deviceTypeId: typeId,
        label,
        model,
        serialNumber: `SN-${roomIdx}-${label.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 9000 + 1000)}`,
        status: "OPERATIONAL",
        installedAt: new Date("2022-09-01"),
      },
    });

  for (let i = 0; i < rooms.length; i++) {
    await mkDevice(i, dtProjector.id, "Front projector", "Epson PowerLite");
    await mkDevice(i, dtPC.id, "Podium PC", "Dell OptiPlex");
    await mkDevice(i, dtDocCam.id, "Document camera", "Elmo TT-12");
    await mkDevice(i, dtSpeakers.id, "Ceiling speakers", "QSC AD");
    await mkDevice(i, dtTouch.id, "Crestron panel", "TSW-1060");
    if (i % 2 === 0) await mkDevice(i, dtMic.id, "Handheld mic", "Shure GLX-D");
  }

  const devices = await prisma.device.findMany({ include: { deviceType: true } });

  const devInRoom = (roomId: string, typeName: string) =>
    devices.find((d) => d.roomId === roomId && d.deviceType.name === typeName);

  type PastTicket = {
    title: string;
    description: string;
    roomIdx: number;
    deviceTypeName: string;
    codes: string[];
    status: string;
    priority: string;
    assignee: typeof tech1 | typeof tech2 | null;
    rootCause: string | null;
    resolution: string | null;
    daysAgo: number;
    workNote: string;
  };

  const past: PastTicket[] = [
    {
      title: "Lecture halted — no PC image",
      description: "Projector fine on doc cam but HDMI from podium shows nothing.",
      roomIdx: 0,
      deviceTypeName: "Instructor PC",
      codes: ["NO_PC_HDMI", "DOC_CAM_OK"],
      status: "CLOSED",
      priority: "HIGH",
      assignee: tech1,
      rootCause: "Windows display output set to wrong mode (duplicate vs extend); driver stuck after update.",
      resolution: "Win+P to extend, updated graphics driver, set default HDMI as primary.",
      daysAgo: 400,
      workNote: "Verified HDMI cable; reseated. Fixed display profile.",
    },
    {
      title: "No PC signal again",
      description: "Same room as last term — HDMI from PC dead, doc cam OK.",
      roomIdx: 0,
      deviceTypeName: "Instructor PC",
      codes: ["NO_PC_HDMI", "DOC_CAM_OK"],
      status: "CLOSED",
      priority: "HIGH",
      assignee: tech2,
      rootCause: "Faulty HDMI extender in podium rack; intermittent pin contact.",
      resolution: "Replaced HDMI balun pair; labeled cable path for future swaps.",
      daysAgo: 200,
      workNote: "Continuity test failed on extender output.",
    },
    {
      title: "Blank projector all sources",
      description: "Nothing shows from PC or doc cam.",
      roomIdx: 1,
      deviceTypeName: "Ceiling Projector",
      codes: ["PROJ_NO_IMAGE"],
      status: "CLOSED",
      priority: "CRITICAL",
      assignee: tech1,
      rootCause: "Projector lamp at end of life; safety interlock prevented strike.",
      resolution: "Replaced lamp module; reset lamp timer; color calibrated.",
      daysAgo: 300,
      workNote: "Lamp hours at 5200.",
    },
    {
      title: "Flickering image mid-class",
      description: "Image cuts in and out every few minutes.",
      roomIdx: 1,
      deviceTypeName: "Ceiling Projector",
      codes: ["PROJ_FLICKER"],
      status: "CLOSED",
      priority: "MEDIUM",
      assignee: tech2,
      rootCause: "Loose HDMI connector at projector pigtail; vibration from HVAC.",
      resolution: "Secured pigtail with strain relief; zip-tied cable to tray.",
      daysAgo: 120,
      workNote: "Wiggle test reproduced issue.",
    },
    {
      title: "Heavy hum in speakers",
      description: "Constant buzz when any audio plays.",
      roomIdx: 2,
      deviceTypeName: "Room Speakers",
      codes: ["AUDIO_HUM"],
      status: "CLOSED",
      priority: "MEDIUM",
      assignee: tech1,
      rootCause: "Ground loop between rack amp and wall plate; unbalanced run.",
      resolution: "Added isolation transformer on line input; grounded rack to single point.",
      daysAgo: 90,
      workNote: "Noise followed volume; not source-dependent.",
    },
    {
      title: "No audio at all",
      description: "No sound from PC or wireless mic.",
      roomIdx: 3,
      deviceTypeName: "Room Speakers",
      codes: ["NO_ROOM_AUDIO", "MIC_DROPS"],
      status: "CLOSED",
      priority: "HIGH",
      assignee: tech2,
      rootCause: "DSP in rack powered off after breaker trip; amps in standby.",
      resolution: "Reset breaker, power-cycled DSP, verified amp output levels.",
      daysAgo: 45,
      workNote: "Front panel showed standby on DSP.",
    },
    {
      title: "Touch panel frozen",
      description: "Cannot change volume or inputs.",
      roomIdx: 4,
      deviceTypeName: "Control Touch Panel",
      codes: ["TOUCH_FREEZE"],
      status: "CLOSED",
      priority: "HIGH",
      assignee: tech1,
      rootCause: "Crestron processor hung after firmware glitch.",
      resolution: "Cold reboot processor; applied patch 1.603; tested macros.",
      daysAgo: 30,
      workNote: "Ping OK but IPID not responding until reboot.",
    },
    {
      title: "Instructor cannot log in",
      description: "Domain login loops on podium PC.",
      roomIdx: 5,
      deviceTypeName: "Instructor PC",
      codes: ["PC_LOGIN_FAIL"],
      status: "CLOSED",
      priority: "MEDIUM",
      assignee: tech2,
      rootCause: "Offline cached credentials expired; network VLAN mis-tagged on port.",
      resolution: "Fixed switch port VLAN; cleared Windows credential cache; rejoined domain.",
      daysAgo: 14,
      workNote: "Port was on guest VLAN by mistake.",
    },
    {
      title: "Colors washed on projector",
      description: "Image looks yellow and dim.",
      roomIdx: 6,
      deviceTypeName: "Ceiling Projector",
      codes: ["PROJ_COLOR_WASHED"],
      status: "CLOSED",
      priority: "LOW",
      assignee: tech1,
      rootCause: "Lamp aging + color temp set to dynamic with high ambient light.",
      resolution: "Replaced lamp; reset color mode to Presentation; cleaned filter.",
      daysAgo: 60,
      workNote: "Filter was clogged.",
    },
  ];

  for (const p of past) {
    const room = rooms[p.roomIdx];
    const device = devInRoom(room.id, p.deviceTypeName);
    const created = new Date();
    created.setDate(created.getDate() - p.daysAgo);
    const closed = new Date(created);
    closed.setDate(closed.getDate() + 1);

    const ticket = await prisma.ticket.create({
      data: {
        title: p.title,
        description: p.description,
        status: p.status,
        priority: p.priority,
        roomId: room.id,
        deviceId: device?.id,
        reporterId: prof.id,
        assigneeId: p.assignee?.id,
        rootCause: p.rootCause,
        resolutionSummary: p.resolution,
        createdAt: created,
        closedAt: closed,
        symptoms: {
          create: p.codes.map((c) => ({ symptomId: sym(c).id })),
        },
      },
    });

    await prisma.workLog.create({
      data: {
        ticketId: ticket.id,
        authorId: p.assignee!.id,
        note: p.workNote,
        hoursWorked: 1.25,
      },
    });
  }

  const openTickets = [
    {
      title: "HDMI from PC not detected",
      description: "Doc cam works; projector shows doc cam; switching to PC is black.",
      roomIdx: 2,
      deviceTypeName: "Instructor PC",
      codes: ["NO_PC_HDMI", "DOC_CAM_OK"] as string[],
      priority: "HIGH",
    },
    {
      title: "Intermittent flicker on wide shots",
      description: "Flicker only when showing slides with white backgrounds.",
      roomIdx: 3,
      deviceTypeName: "Ceiling Projector",
      codes: ["PROJ_FLICKER"],
      priority: "MEDIUM",
    },
    {
      title: "Buzz when laptop aux plugged in",
      description: "Hum present only when guest laptop connected.",
      roomIdx: 5,
      deviceTypeName: "Room Speakers",
      codes: ["AUDIO_HUM"],
      priority: "LOW",
    },
  ];

  for (const o of openTickets) {
    const room = rooms[o.roomIdx];
    const device = devInRoom(room.id, o.deviceTypeName);
    await prisma.ticket.create({
      data: {
        title: o.title,
        description: o.description,
        status: "OPEN",
        priority: o.priority,
        roomId: room.id,
        deviceId: device?.id,
        reporterId: staff.id,
        assigneeId: tech1.id,
        symptoms: {
          create: o.codes.map((c) => ({ symptomId: sym(c).id })),
        },
      },
    });
  }

  await prisma.ticket.create({
    data: {
      title: "Scheduled PM — lamp hours check",
      description: "Routine classroom sweep.",
      status: "IN_PROGRESS",
      priority: "LOW",
      roomId: rooms[1].id,
      deviceId: devInRoom(rooms[1].id, "Ceiling Projector")?.id,
      reporterId: admin.id,
      assigneeId: tech2.id,
      symptoms: { create: [{ symptomId: sym("PROJ_COLOR_WASHED").id }] },
    },
  });

  console.log("Seed complete: buildings, rooms, devices, symptoms, tickets, work logs.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
