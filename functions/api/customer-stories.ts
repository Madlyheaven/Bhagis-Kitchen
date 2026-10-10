import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { customerStories } from "../../drizzle/schema";
import { z } from "zod";
import { isAdminRequest as hasAdminAccess } from "../../lib/security";

const submitSchema = z.object({
  name: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(100),
  text: z.string().trim().min(10).max(2000),
  rating: z.number().int().min(1).max(5),
  zone: z.enum(["shelf", "food"]),
  productId: z.string().trim().min(1).max(160).optional(),
});

// ─── GET /api/customer-stories ────────────────────────────────────────────────
export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const d1 = context.env.DB;
    if (!d1) return Response.json({ error: "Database not available" }, { status: 503 });

    const db = getDb(d1);
    const { searchParams } = new URL(context.request.url);
    const isAdminRequest = searchParams.get("admin") === "1";
    const productId = searchParams.get("productId");
    const wantsProductSummaries = searchParams.get("productSummaries") === "1";

    // Admin mode: return ALL stories if token is valid
    if (isAdminRequest) {
      if (!(await hasAdminAccess(context.request, context.env))) {
        return Response.json({ error: "Unauthorized." }, { status: 401 });
      }
      const stories = await db
        .select()
        .from(customerStories)
        .orderBy(desc(customerStories.createdAt))
        .limit(500);
      return Response.json({ ok: true, stories });
    }

    // Public mode: approved feedback only. Product reviews and general
    // testimonials intentionally stay separate even though they share a table.
    const zone = searchParams.get("zone") as "shelf" | "food" | null;
    if (zone && !["shelf", "food"].includes(zone)) {
      return Response.json({ error: "Invalid store zone." }, { status: 400 });
    }

    if (wantsProductSummaries) {
      const rows = await db
        .select({
          productId: customerStories.productId,
          rating: customerStories.rating,
          count: sql<number>`count(*)`,
        })
        .from(customerStories)
        .where(
          and(
            eq(customerStories.isApproved, true),
            isNotNull(customerStories.productId),
            zone ? eq(customerStories.zone, zone) : undefined,
          ),
        )
        .groupBy(customerStories.productId, customerStories.rating);

      const summaries = new Map<
        string,
        { total: number; ratingTotal: number }
      >();
      for (const row of rows) {
        if (!row.productId) continue;
        const count = Number(row.count) || 0;
        const current = summaries.get(row.productId) ?? {
          total: 0,
          ratingTotal: 0,
        };
        current.total += count;
        current.ratingTotal += row.rating * count;
        summaries.set(row.productId, current);
      }

      return Response.json(
        {
          ok: true,
          summaries: Object.fromEntries(
            Array.from(summaries, ([id, summary]) => [
              id,
              {
                total: summary.total,
                avgRating:
                  summary.total > 0
                    ? Math.round((summary.ratingTotal / summary.total) * 10) / 10
                    : 0,
              },
            ]),
          ),
        },
        { headers: { "Cache-Control": "public, max-age=30" } },
      );
    }

    if (productId) {
      const requestedRating = Number(searchParams.get("rating") ?? 0);
      const rating = Number.isInteger(requestedRating) && requestedRating >= 1 && requestedRating <= 5
        ? requestedRating
        : null;
      const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
      const pageSize = Math.min(
        5,
        Math.max(1, Number.parseInt(searchParams.get("pageSize") ?? "2", 10) || 2),
      );
      const baseWhere = and(
        eq(customerStories.isApproved, true),
        eq(customerStories.productId, productId),
        zone ? eq(customerStories.zone, zone) : undefined,
      );

      const [breakdownRows, stories] = await Promise.all([
        db
          .select({
            rating: customerStories.rating,
            count: sql<number>`count(*)`,
          })
          .from(customerStories)
          .where(baseWhere)
          .groupBy(customerStories.rating),
        db
          .select()
          .from(customerStories)
          .where(
            and(
              baseWhere,
              rating ? eq(customerStories.rating, rating) : undefined,
            ),
          )
          .orderBy(desc(customerStories.createdAt), desc(customerStories.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize),
      ]);

      const breakdown = [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: Number(
          breakdownRows.find((row) => row.rating === star)?.count ?? 0,
        ),
      }));
      const total = breakdown.reduce((sum, item) => sum + item.count, 0);
      const ratingTotal = breakdown.reduce(
        (sum, item) => sum + item.star * item.count,
        0,
      );
      const filteredTotal = rating
        ? (breakdown.find((item) => item.star === rating)?.count ?? 0)
        : total;

      return Response.json(
        {
          ok: true,
          stories,
          summary: {
            total,
            avgRating:
              total > 0 ? Math.round((ratingTotal / total) * 10) / 10 : 0,
            breakdown,
          },
          pagination: {
            page,
            pageSize,
            total: filteredTotal,
            totalPages: Math.max(1, Math.ceil(filteredTotal / pageSize)),
          },
        },
        { headers: { "Cache-Control": "public, max-age=30" } },
      );
    }

    const whereClause = and(
      eq(customerStories.isApproved, true),
      zone ? eq(customerStories.zone, zone) : undefined,
      isNull(customerStories.productId),
    );

    const stories = await db
      .select()
      .from(customerStories)
      .where(whereClause)
      .orderBy(desc(customerStories.createdAt))
      .limit(100);

    return Response.json({ ok: true, stories });
  } catch (err) {
    console.error("[GET /api/customer-stories] Error:", err);
    return Response.json({ error: "Failed to fetch stories." }, { status: 500 });
  }
};

// ─── POST /api/customer-stories ───────────────────────────────────────────────
export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const d1 = context.env.DB;
    if (!d1) return Response.json({ error: "Database not available" }, { status: 503 });

    const body = await context.request.json();
    const parsed = submitSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb(d1);
    const [story] = await db
      .insert(customerStories)
      .values({
        name: parsed.data.name,
        location: parsed.data.location,
        text: parsed.data.text,
        rating: parsed.data.rating,
        isApproved: false,
        zone: parsed.data.zone,
        productId: parsed.data.productId ?? null,
      })
      .returning();

    return Response.json({
      ok: true,
      story,
      message: "Your story has been submitted and will appear after review. Thank you! 🙏",
    });
  } catch (err) {
    console.error("[POST /api/customer-stories] Error:", err);
    return Response.json({ error: "Failed to submit story." }, { status: 500 });
  }
};

// ─── PATCH /api/customer-stories?id=X&action=approve|reject  (admin) ─────────
export const onRequestPatch: PagesFunction<Env> = async (context) => {
  try {
    if (!(await hasAdminAccess(context.request, context.env))) {
      return Response.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(context.request.url);
    const id = parseInt(searchParams.get("id") ?? "");
    const action = searchParams.get("action");

    if (isNaN(id) || !["approve", "reject"].includes(action ?? "")) {
      return Response.json(
        { error: "Required: id (number) and action (approve|reject)" },
        { status: 400 }
      );
    }

    const d1 = context.env.DB;
    if (!d1) return Response.json({ error: "Database not available" }, { status: 503 });

    const db = getDb(d1);

    if (action === "reject") {
      // Hard delete rejected stories
      await db.delete(customerStories).where(eq(customerStories.id, id));
      return Response.json({ ok: true, action: "deleted", id });
    }

    const [updated] = await db
      .update(customerStories)
      .set({ isApproved: true })
      .where(eq(customerStories.id, id))
      .returning({ id: customerStories.id });

    if (!updated) return Response.json({ error: "Story not found." }, { status: 404 });
    return Response.json({ ok: true, action, id });
  } catch (err) {
    console.error("[PATCH /api/customer-stories] Error:", err);
    return Response.json({ error: "Failed to update story." }, { status: 500 });
  }
};
