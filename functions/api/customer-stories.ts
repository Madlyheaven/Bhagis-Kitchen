// ─── GET  /api/customer-stories          → list approved stories ─────────────
// ─── POST /api/customer-stories          → submit a new story ────────────────
// ─── PATCH /api/customer-stories?id=X&action=approve|reject  → admin mod ─────

import { eq, desc } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { customerStories } from "../../drizzle/schema";
import { z } from "zod";

const submitSchema = z.object({
  name: z.string().min(1).max(100),
  location: z.string().min(1).max(100),
  text: z.string().min(10).max(2000),
  rating: z.number().int().min(1).max(5),
});

// ─── GET /api/customer-stories ────────────────────────────────────────────────
export const onRequestGet = async (context: any) => {
  try {
    const d1 = context.env.DB;
    if (!d1) return Response.json({ error: "Database not available" }, { status: 503 });

    const db = getDb(d1);
    const { searchParams } = new URL(context.request.url);
    const isAdminRequest = searchParams.get("admin") === "1";

    // Admin mode: return ALL stories (pending + approved) if token is valid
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
        .limit(200);
      return Response.json({ ok: true, stories });
    }

    // Public mode: only approved stories
    const stories = await db
      .select()
      .from(customerStories)
      .where(eq(customerStories.isApproved, true))
      .orderBy(desc(customerStories.createdAt))
      .limit(100);

    return Response.json({ ok: true, stories });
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
        isApproved: false, // pending your review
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
export const onRequestPatch = async (context: any) => {
  try {
    // ── Auth check ──────────────────────────────────────────────────────────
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
    const [updated] = await db
      .update(customerStories)
      .set({ isApproved: action === "approve" })
      .where(eq(customerStories.id, id))
      .returning({ id: customerStories.id });

    if (!updated) return Response.json({ error: "Story not found." }, { status: 404 });

    return Response.json({ ok: true, action, id });
  } catch (err) {
    console.error("[PATCH /api/customer-stories] Error:", err);
    return Response.json({ error: "Failed to update story." }, { status: 500 });
  }
};
