import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-server";
import { NextResponse } from "next/server";

/** Authenticated user picklists for assignment and work-log authors. */
export async function GET(request: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const purpose = new URL(request.url).searchParams.get("purpose");

  if (purpose === "assignment") {
    if (viewer.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const users = await prisma.user.findMany({
      where: { role: { in: ["TECHNICIAN", "ADMIN"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true },
    });
    return NextResponse.json(users);
  }

  if (purpose === "internal-directory") {
    if (viewer.role !== "ADMIN" && viewer.role !== "TECHNICIAN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const users = await prisma.user.findMany({
      where: { NOT: { role: "PORTAL" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true },
    });
    return NextResponse.json(users);
  }

  if (purpose === "maintenance") {
    if (viewer.role === "ADMIN") {
      const users = await prisma.user.findMany({
        where: { role: { in: ["TECHNICIAN", "ADMIN"] } },
        orderBy: { name: "asc" },
        select: { id: true, name: true, email: true, role: true },
      });
      return NextResponse.json(users);
    }
    if (viewer.role === "TECHNICIAN") {
      return NextResponse.json([
        { id: viewer.id, name: viewer.name, email: viewer.email, role: viewer.role },
      ]);
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(
    { error: "Missing ?purpose=assignment|maintenance|internal-directory" },
    { status: 400 },
  );
}
