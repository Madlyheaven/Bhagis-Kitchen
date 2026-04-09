import { NextRequest, NextResponse } from "next/server";

export async function POST(_req: NextRequest) {
  // TODO: handle Shiprocket status updates and tracking
  return NextResponse.json({ ok: true });
}

