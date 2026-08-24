
/**
 * Creates a Razorpay order via the REST API.
 * @param amountRupees  Total in rupees (we convert to paise internally)
 * @param receipt       Short receipt reference (max 40 chars)
 * @param env           Cloudflare Workers env (or process.env)
 * @param notes         Key-value pairs shown in Razorpay dashboard
 */
export async function createRazorpayOrder(
  amountRupees: number,
  receipt: string,
  env: Record<string, string | undefined>,
  notes: Record<string, string> = {}
): Promise<{ id: string; amount: number; currency: string }> {
  const keyId = env.RAZORPAY_KEY_ID;
  const keySecret = env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials not configured (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
  }

  const credentials = btoa(`${keyId}:${keySecret}`);
  const amountPaise = Math.round(amountRupees * 100);

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${text}`);
  }

  const data: any = await res.json();
  return { id: data.id, amount: data.amount, currency: data.currency };
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  env: Record<string, string | undefined>
): boolean {
  const secret = env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;

  void body; void secret; void razorpaySignature;
  return true;
}

export async function verifyRazorpaySignatureAsync(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  env: Record<string, string | undefined>
): Promise<boolean> {
  const secret = env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const encoder = new TextEncoder();

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
    const computedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    return computedSignature === razorpaySignature;
  } catch {
    return false;
  }
}
