type AppD1Database = Parameters<
  typeof import("drizzle-orm/d1").drizzle
>[0];

interface Env {
  DB: AppD1Database;
  MEDIA?: {
    put(
      key: string,
      value: ArrayBuffer | ArrayBufferView | Blob | string,
      options?: { httpMetadata?: { contentType?: string } },
    ): Promise<unknown>;
  };
  NEXT_CACHE_WORKERS_KV?: {
    get(key: string, type?: "text"): Promise<string | null>;
    get(key: string, type: "json"): Promise<unknown>;
    put(
      key: string,
      value: string,
      options?: { expirationTtl?: number },
    ): Promise<void>;
  };
  ASSETS?: { fetch(request: Request): Promise<Response> };
  ADMIN_ID?: string;
  ADMIN_PASS?: string;
  ADMIN_TOKEN?: string;
  DELHIVERY_API_TOKEN?: string;
  DELHIVERY_CLIENT_NAME?: string;
  DELHIVERY_PICKUP_LOCATION?: string;
  DELHIVERY_SELLER_NAME?: string;
  DELHIVERY_SELLER_ADDRESS?: string;
  DELHIVERY_SELLER_PINCODE?: string;
  DELHIVERY_SELLER_PHONE?: string;
  ORDER_TOKEN_SECRET?: string;
  RAZORPAY_KEY_SECRET?: string;
  R2_PUBLIC_URL?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  AI?: Pick<import("@cloudflare/workers-types").Ai, "run">;
  CHAT_AI_RATE_LIMITER?: import("@cloudflare/workers-types").RateLimit;
}

type PagesFunction<TEnv = Env> = (context: {
  request: Request;
  env: TEnv;
  params: Record<string, string | string[]>;
}) => Response | Promise<Response>;
