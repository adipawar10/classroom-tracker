import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { User } from "@prisma/client";

export async function getCurrentUser(): Promise<User | null> {
  const s = await getSession();
  if (!s) return null;
  return prisma.user.findUnique({ where: { id: s.userId } });
}

export function isAdmin(role: string) {
  return role === "ADMIN";
}

export function isTechnician(role: string) {
  return role === "TECHNICIAN";
}

export function canMaintainTickets(role: string) {
  return isAdmin(role) || isTechnician(role);
}
