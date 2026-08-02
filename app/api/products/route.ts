import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { products } from "@/drizzle/schema";

const productsQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
});

export async function GET(req: NextRequest) {

  const d1 = (req as any).cf?.env?.DB as any | undefined;
  if (!d1) {
    return NextResponse.json({ error: "Database not available." }, { status: 503 });
  }

  const url = new URL(req.url);
  const parsed = productsQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // TODO: add search/filter logic (Phase 2)
  const db = getDb(d1);
  const data = await db.select().from(products).limit(50);

  return NextResponse.json(
    { products: data },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" } },
  );
}
