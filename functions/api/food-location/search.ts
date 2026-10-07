import { z } from "zod";
import {
  BASE_LAT,
  BASE_LON,
  getStraightLineDistance,
} from "../../../lib/food/delivery-calc";

const querySchema = z.string().trim().min(3).max(120);
const MAX_DELIVERY_KM = 35;
const CACHE_TTL_SECONDS = 6 * 60 * 60;

type KvCache = {
  get(key: string, type: "json"): Promise<unknown>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number },
  ): Promise<void>;
};

type NominatimResult = {
  place_id?: number;
  display_name?: string;
  lat?: string;
  lon?: string;
};

type SearchResult = {
  id: string;
  label: string;
  lat: number;
  lon: number;
};

async function hashQuery(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export const onRequestGet = async (context: {
  request: Request;
  env: { NEXT_CACHE_WORKERS_KV?: KvCache };
  waitUntil(promise: Promise<unknown>): void;
}) => {
  const requestUrl = new URL(context.request.url);
  const parsedQuery = querySchema.safeParse(requestUrl.searchParams.get("q"));
  if (!parsedQuery.success) {
    return Response.json(
      { error: "Enter at least 3 characters to search for an area, landmark, or address." },
      { status: 400 },
    );
  }

  const query = parsedQuery.data.replace(/\s+/g, " ");
  const cacheKey = `food-location:v1:${await hashQuery(query.toLowerCase())}`;
  const cached = await context.env.NEXT_CACHE_WORKERS_KV?.get(cacheKey, "json");
  if (cached && typeof cached === "object" && "results" in cached) {
    return Response.json(cached, {
      headers: { "Cache-Control": "private, max-age=300" },
    });
  }

  const upstreamUrl = new URL("https://nominatim.openstreetmap.org/search");
  upstreamUrl.searchParams.set("format", "jsonv2");
  upstreamUrl.searchParams.set("q", query);
  upstreamUrl.searchParams.set("limit", "6");
  upstreamUrl.searchParams.set("countrycodes", "in");
  upstreamUrl.searchParams.set("addressdetails", "1");
  upstreamUrl.searchParams.set(
    "viewbox",
    `${BASE_LON - 0.42},${BASE_LAT + 0.4},${BASE_LON + 0.42},${BASE_LAT - 0.4}`,
  );
  upstreamUrl.searchParams.set("bounded", "1");

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        Accept: "application/json",
        "Accept-Language": "en-IN,en;q=0.9",
        "User-Agent": `BhagisKitchen/1.0 (${requestUrl.origin})`,
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!upstream.ok) {
      throw new Error(`Location search returned ${upstream.status}.`);
    }

    const rawResults = (await upstream.json()) as NominatimResult[];
    const results = rawResults
      .map((result): SearchResult | null => {
        const lat = Number(result.lat);
        const lon = Number(result.lon);
        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lon) ||
          !result.display_name
        ) {
          return null;
        }
        if (getStraightLineDistance(lat, lon) > MAX_DELIVERY_KM) return null;
        return {
          id: String(result.place_id ?? `${lat},${lon}`),
          label: result.display_name,
          lat,
          lon,
        };
      })
      .filter((result): result is SearchResult => result !== null)
      .slice(0, 5);

    const payload = { results };
    if (context.env.NEXT_CACHE_WORKERS_KV) {
      context.waitUntil(
        context.env.NEXT_CACHE_WORKERS_KV.put(
          cacheKey,
          JSON.stringify(payload),
          { expirationTtl: CACHE_TTL_SECONDS },
        ).catch((error) => {
          console.error("[food-location/search] Cache write failed.", error);
        }),
      );
    }

    return Response.json(payload, {
      headers: { "Cache-Control": "private, max-age=300" },
    });
  } catch (error) {
    console.error("[food-location/search] Search failed.", error);
    return Response.json(
      { error: "Location search is temporarily unavailable. You can still use your current location or move the pin manually." },
      { status: 503 },
    );
  }
};
