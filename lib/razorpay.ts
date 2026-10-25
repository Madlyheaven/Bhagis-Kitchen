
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
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${text}`);
  }

  const data = await res.json() as { id: string; amount: number; currency: string };
  return { id: data.id, amount: data.amount, currency: data.currency };
}

export interface RazorpayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  captured: boolean;
}

/** A signed checkout response alone does not prove that payment was captured. */
export async function fetchRazorpayPayment(
  paymentId: string,
  env: Record<string, string | undefined>,
): Promise<RazorpayPayment> {
  const keyId = env.RAZORPAY_KEY_ID;
  const keySecret = env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay credentials not configured.");
  const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Could not fetch Razorpay payment (${response.status}).`);
  return response.json() as Promise<RazorpayPayment>;
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  env: Record<string, string | undefined>
): boolean {
  void razorpayOrderId;
  void razorpayPaymentId;
  void razorpaySignature;
  void env;
  throw new Error("Use verifyRazorpaySignatureAsync for payment verification.");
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
      ["verify"]
    );

    if (!/^[a-f0-9]{64}$/i.test(razorpaySignature)) return false;
    const signatureBytes = new Uint8Array(
      razorpaySignature.match(/.{2}/g)!.map((byte) => Number.parseInt(byte, 16))
    );

    return crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      encoder.encode(body)
    );
  } catch {
    return false;
  }
}
