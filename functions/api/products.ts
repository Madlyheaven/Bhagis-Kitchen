import { z } from "zod";
import { getDb } from "../../lib/db";
import { products } from "../../drizzle/schema";

const productsQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
});

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const req = context.request;
  const d1 = context.env.DB;
  
  if (!d1) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }

  const url = new URL(req.url);
  const parsed = productsQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
  });

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid query", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = getDb(d1);
  const data = await db.select().from(products).limit(50);

  return Response.json(
    { products: data },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" } },
  );
};
