import { NextRequest, NextResponse } from "next/server";

export async function POST(_req: NextRequest) {
  // TODO: verify Razorpay signature and update order/payment status
  return NextResponse.json({ ok: true });
}

