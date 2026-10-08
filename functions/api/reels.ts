// ─── GET  /api/reels        → list active reels (storefront) ─────────────────
// ─── POST /api/reels        → create a new reel record (admin) ───────────────
// ─── PATCH /api/reels/[id]  → update reel metadata (admin) ──────────────────
//
// Reels are your own mp4 videos stored in Cloudflare R2.
// Upload workflow:
//   1. POST /api/upload with scope=reels, kind=video  → get back { key, url }
//   2. POST /api/upload with scope=reels, kind=image  → thumbnail { key, url }
//   3. POST /api/reels with { title, videoKey, thumbnailKey, ... } → creates DB record
// ─────────────────────────────────────────────────────────────────────────────


import { eq, asc, desc } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { reels } from "../../drizzle/schema";
import { getPublicUrl } from "../../lib/r2";
import { z } from "zod";
import { isAdminRequest, unauthorizedResponse } from "../../lib/security";

const createReelSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  videoKey: z.string().min(1),
  thumbnailKey: z.string().optional(),
  linkedProductId: z.number().int().optional(),
  durationSeconds: z.number().int().optional(),
  sortOrder: z.number().int().optional().default(0),
});

// ─── GET /api/reels ───────────────────────────────────────────────────────────
export const onRequestGet = async (context: any) => {
  const req = context.request;
  
  try {

    const env = (req as any).cf?.env ?? process.env;
    const d1 = (env as any).DB as any | undefined;

    if (!d1) {
      return Response.json(
        { error: "Database not available" },
        { status: 503 }
      );
    }

    const db = getDb(d1);

    const allReels = await db
      .select()
      .from(reels)
      .where(eq(reels.isActive, true))
      .orderBy(asc(reels.sortOrder), desc(reels.createdAt));

    // Attach public URLs
    const withUrls = allReels.map((reel) => ({
      ...reel,
      videoUrl: getPublicUrl(reel.videoKey, context.env),
      thumbnailUrl: reel.thumbnailKey ? getPublicUrl(reel.thumbnailKey, context.env) : null,
    }));

    return Response.json({ ok: true, reels: withUrls });
  } catch (err) {
    console.error("[GET /api/reels] Error:", err);
    return Response.json(
      { error: "Failed to fetch reels." },
      { status: 500 }
    );
  }
}

// ─── POST /api/reels ──────────────────────────────────────────────────────────
export const onRequestPost = async (context: any) => {
  const req = context.request;

  if (!(await isAdminRequest(req, context.env))) return unauthorizedResponse();
  
  try {

    const env = context.env;
    const d1 = env.DB;

    if (!d1) {
      return Response.json(
        { error: "Database not available" },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = createReelSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb(d1);

    const [newReel] = await db
      .insert(reels)
      .values({
        title: parsed.data.title,
        description: parsed.data.description,
        videoKey: parsed.data.videoKey,
        thumbnailKey: parsed.data.thumbnailKey,
        linkedProductId: parsed.data.linkedProductId,
        durationSeconds: parsed.data.durationSeconds,
        sortOrder: parsed.data.sortOrder ?? 0,
        isActive: true,
      })
      .returning();

    return Response.json({
      ok: true,
      reel: {
        ...newReel,
        videoUrl: getPublicUrl(newReel.videoKey, context.env),
        thumbnailUrl: newReel.thumbnailKey
          ? getPublicUrl(newReel.thumbnailKey, context.env)
          : null,
      },
    });
  } catch (err) {
    console.error("[POST /api/reels] Error:", err);
    return Response.json(
      { error: "Failed to create reel." },
      { status: 500 }
    );
  }
}
