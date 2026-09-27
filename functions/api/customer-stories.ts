import { eq, desc, and } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { customerStories } from "../../drizzle/schema";
import { z } from "zod";

const submitSchema = z.object({
  name: z.string().min(1).max(100),
  location: z.string().min(1).max(100),
  text: z.string().min(10).max(2000),
  rating: z.number().int().min(1).max(5),
  zone: z.enum(["shelf", "food"]),
});

// ─── GET /api/customer-stories ────────────────────────────────────────────────
export const onRequestGet = async (context: any) => {
  try {
    const d1 = context.env.DB;
    if (!d1) return Response.json({ error: "Database not available" }, { status: 503 });

    const db = getDb(d1);
    const { searchParams } = new URL(context.request.url);
    const isAdminRequest = searchParams.get("admin") === "1";
    const productId = searchParams.get("productId");

    // Admin mode: return ALL stories if token is valid
    if (isAdminRequest) {
      const authHeader = context.request.headers.get("Authorization") ?? "";
      const adminToken = context.env.ADMIN_TOKEN ?? "dev-admin-token";
      if (authHeader !== `Bearer ${adminToken}`) {
        return Response.json({ error: "Unauthorized." }, { status: 401 });
      }
      const stories = await db
        .select()
        .from(customerStories)
        .orderBy(desc(customerStories.createdAt))
        .limit(500);
      return Response.json({ ok: true, stories });
    }

    // Public mode: approved stories filtered by zone
    const zone = searchParams.get("zone") as "shelf" | "food" | null;
    const whereClause = zone
      ? and(eq(customerStories.isApproved, true), eq((customerStories as any).zone, zone))
      : eq(customerStories.isApproved, true);

    const stories = await db
      .select()
      .from(customerStories)
      .where(whereClause)
      .orderBy(desc(customerStories.createdAt))
      .limit(100);

    const productStories = productId
      ? stories.filter((story) => {
          const record = story as unknown as Record<string, unknown>;
          return String(record.productId ?? record.product_id ?? "") === productId;
        })
      : stories;

    return Response.json({ ok: true, stories: productStories });
  } catch (err) {
    console.error("[GET /api/customer-stories] Error:", err);
    return Response.json({ error: "Failed to fetch stories." }, { status: 500 });
  }
};

// ─── POST /api/customer-stories ───────────────────────────────────────────────
export const onRequestPost = async (context: any) => {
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
        ...(parsed.data.zone ? { zone: parsed.data.zone } : {}),
      } as any)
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
export const onRequestPatch = async (context: any) => {
  try {
    const authHeader = context.request.headers.get("Authorization") ?? "";
    const adminToken = context.env.ADMIN_TOKEN ?? "dev-admin-token";
    if (authHeader !== `Bearer ${adminToken}`) {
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
