// ─── POST /api/upload ──────────────────────────────────────────────────────────
// Admin-only endpoint to upload product images, reel thumbnails, category images
// etc. directly to Cloudflare R2.
//
// Accepts multipart/form-data with fields:
//   file   — the binary file
//   scope  — "products" | "categories" | "reels" | "reviews"
//   id     — the entity ID (product id, reel id, etc.)
//   kind   — "image" | "video"
//
// Returns: { ok: true, key: "products/1/hero.webp", url: "https://pub-xxx.r2.dev/..." }
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { uploadToR2, validateUpload, buildR2Key } from "@/lib/r2";

export async function POST(req: NextRequest) {
  try {
    // ── Parse multipart form ──────────────────────────────────────────────────
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const scope = formData.get("scope") as string | null;
    const id = formData.get("id") as string | null;
    const kind = (formData.get("kind") as string | null) ?? "image";

    if (!file || !scope || !id) {
      return NextResponse.json(
        { error: "Missing required fields: file, scope, id" },
        { status: 400 }
      );
    }

    if (!["products", "categories", "reels", "reviews"].includes(scope)) {
      return NextResponse.json(
        { error: "Invalid scope. Must be: products, categories, reels, or reviews" },
        { status: 400 }
      );
    }

    if (!["image", "video"].includes(kind)) {
      return NextResponse.json(
        { error: "Invalid kind. Must be: image or video" },
        { status: 400 }
      );
    }

    // ── Validate type & size ──────────────────────────────────────────────────
    const validation = validateUpload(
      file.type,
      file.size,
      kind as "image" | "video"
    );
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // ── Build R2 key ──────────────────────────────────────────────────────────
    const r2Key = buildR2Key(
      scope as "products" | "categories" | "reels" | "reviews",
      id,
      file.name
    );

    // ── Upload to R2 ──────────────────────────────────────────────────────────
    const bytes = await file.arrayBuffer();
    const url = await uploadToR2(r2Key, Buffer.from(bytes), file.type);

    return NextResponse.json({ ok: true, key: r2Key, url });
  } catch (err) {
    console.error("[/api/upload] Error:", err);
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }
}


