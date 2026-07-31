// ─── GET  /api/reviews?productId=X   → list approved reviews for a product ────
// ─── POST /api/reviews               → submit a new review ────────────────────
// ─── PATCH /api/reviews/[id]         → admin: approve / reject a review ────────
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { reviews, products } from "@/drizzle/schema";
import { z } from "zod";
import { getPublicUrl } from "@/lib/r2";

const submitReviewSchema = z.object({
  userId: z.number().int().positive(),
  productId: z.number().int().positive(),
  orderId: z.number().int().optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().max(2000).optional(),
  // Array of R2 keys from /api/upload
  imageKeys: z.array(z.string()).max(4).optional().default([]),
});

// ─── GET /api/reviews?productId=X ────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = parseInt(searchParams.get("productId") ?? "");

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: "productId query param is required" },
        { status: 400 }
      );
    }


    const d1 = (req as any).cf?.env?.DB as any | undefined;
    if (!d1) {
      return NextResponse.json({ error: "Database not available" }, { status: 503 });
    }

    const db = getDb(d1);

    const productReviews = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.productId, productId),
          eq(reviews.isApproved, true)
        )
      )
      .orderBy(desc(reviews.createdAt))
      .limit(50);

    // Attach public image URLs
    const withUrls = productReviews.map((r) => {
      const keys: string[] = JSON.parse(r.imageKeys || "[]");
      return {
        ...r,
        images: keys.map((k) => getPublicUrl(k)),
      };
    });

    // Compute summary stats
    const total = withUrls.length;
    const avgRating =
      total > 0
        ? withUrls.reduce((sum, r) => sum + r.rating, 0) / total
        : 0;

    return NextResponse.json({
      ok: true,
      reviews: withUrls,
      summary: {
        total,
        avgRating: Math.round(avgRating * 10) / 10,
        breakdown: [5, 4, 3, 2, 1].map((star) => ({
          star,
          count: withUrls.filter((r) => r.rating === star).length,
        })),
      },
    });
  } catch (err) {
    console.error("[GET /api/reviews] Error:", err);
    return NextResponse.json({ error: "Failed to fetch reviews." }, { status: 500 });
  }
}

// ─── POST /api/reviews ────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {

    const d1 = (req as any).cf?.env?.DB as any | undefined;
    if (!d1) {
      return NextResponse.json({ error: "Database not available" }, { status: 503 });
    }

    const body = await req.json();
    const parsed = submitReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb(d1);
    const data = parsed.data;

    // Check if the user already reviewed this product
    const existing = await db
      .select({ id: reviews.id })
      .from(reviews)
      .where(
        and(eq(reviews.userId, data.userId), eq(reviews.productId, data.productId))
      )
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "You have already reviewed this product." },
        { status: 409 }
      );
    }

    const [newReview] = await db
      .insert(reviews)
      .values({
        userId: data.userId,
        productId: data.productId,
        orderId: data.orderId,
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        imageKeys: JSON.stringify(data.imageKeys ?? []),
        isApproved: false, // pending moderation
        isVerifiedPurchase: data.orderId != null,
      })
      .returning();

    return NextResponse.json({
      ok: true,
      review: newReview,
      message: "Review submitted! It will appear after moderation.",
    });
  } catch (err) {
    console.error("[POST /api/reviews] Error:", err);
    return NextResponse.json({ error: "Failed to submit review." }, { status: 500 });
  }
}

// ─── PATCH /api/reviews?id=X&action=approve|reject  (admin) ──────────────────
export async function PATCH(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const reviewId = parseInt(searchParams.get("id") ?? "");
    const action = searchParams.get("action"); // "approve" | "reject"

    if (isNaN(reviewId) || !["approve", "reject"].includes(action ?? "")) {
      return NextResponse.json(
        { error: "Required: id (number) and action (approve|reject)" },
        { status: 400 }
      );
    }


    const d1 = (req as any).cf?.env?.DB as any | undefined;
    if (!d1) {
      return NextResponse.json({ error: "Database not available" }, { status: 503 });
    }

    const db = getDb(d1);
    const isApproved = action === "approve";

    const [updated] = await db
      .update(reviews)
      .set({ isApproved, updatedAt: Math.floor(Date.now() / 1000) })
      .where(eq(reviews.id, reviewId))
      .returning({ id: reviews.id, productId: reviews.productId, rating: reviews.rating });

    if (!updated) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    // If approving, update the product's cached avgRating + reviewCount
    if (isApproved) {
      const allApproved = await db
        .select({ rating: reviews.rating })
        .from(reviews)
        .where(
          and(
            eq(reviews.productId, updated.productId),
            eq(reviews.isApproved, true)
          )
        );

      const count = allApproved.length;
      const avg =
        count > 0
          ? allApproved.reduce((s, r) => s + r.rating, 0) / count
          : 0;

      await db
        .update(products)
        .set({
          avgRating: Math.round(avg * 10) / 10,
          reviewCount: count,
          updatedAt: Math.floor(Date.now() / 1000),
        })
        .where(eq(products.id, updated.productId));
    }

    return NextResponse.json({ ok: true, action, reviewId });
  } catch (err) {
    console.error("[PATCH /api/reviews] Error:", err);
    return NextResponse.json({ error: "Failed to update review." }, { status: 500 });
  }
}
