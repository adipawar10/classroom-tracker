import { prisma } from "@/lib/prisma";
import { EXPLORER_QUERIES, explorerQueryList } from "@/lib/explorer-queries";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !EXPLORER_QUERIES[id]) {
    return NextResponse.json({ queries: explorerQueryList() });
  }

  const meta = EXPLORER_QUERIES[id];
  try {
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(meta.sql.trim());
    return NextResponse.json({ meta: { title: meta.title, description: meta.description }, rows });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Query failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
