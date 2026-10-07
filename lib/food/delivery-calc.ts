// ─── Bhagi's Kitchen — Delivery Calculation ──────────────────────────────────
// Uses browser Geolocation API to find user's coordinates.
// Uses free OSRM (Open Source Routing Machine) API for driving distance.
// Base coordinates: Bhagi's Kitchen — Ravi Prakash Plot (17.2854242° N, 78.5349562° E).
//
// Door-delivery fee formula:
//   ≤ 2 km  → ₹35 (base fare)
//   > 2 km  → ₹35 + (distance − 2) × ₹15  (rounded to nearest rupee)

export const BASE_LAT = 17.2854242;
export const BASE_LON = 78.5349562;

export interface DeliveryResult {
  distanceKm: number;
  feeRs: number;
  source: "routing" | "conservative_estimate";
}

export function calculateDeliveryFee(distanceKm: number): number {
  if (distanceKm <= 2) return 35;
  return Math.round(35 + (distanceKm - 2) * 15);
}

export function getStraightLineDistance(
  userLat: number,
  userLon: number,
): number {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(userLat - BASE_LAT);
  const longitudeDelta = toRadians(userLon - BASE_LON);
  const originLatitude = toRadians(BASE_LAT);
  const userLatitude = toRadians(userLat);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(userLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;

  return Number(
    (2 * earthRadiusKm * Math.asin(Math.sqrt(haversine))).toFixed(1),
  );
}

/**
 * Fetches the driving distance from the user's location to MVSR Engineering College
 * using the OSRM routing API.
 */
export async function getDrivingDistance(
  userLat: number,
  userLon: number,
): Promise<DeliveryResult | null> {
  if (!Number.isFinite(userLat) || !Number.isFinite(userLon)) return null;

  const coordinates = `${userLon},${userLat};${BASE_LON},${BASE_LAT}`;
  const routingUrls = [
    `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=false`,
    `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coordinates}?overview=false`,
  ];

  for (const url of routingUrls) {
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4500),
      });
      if (!response.ok) continue;
      const data = await response.json() as {
        code?: string;
        routes?: Array<{ distance?: number }>;
      };
      const distanceMeters = data.routes?.[0]?.distance;
      if (data.code !== "Ok" || !Number.isFinite(distanceMeters)) continue;
      const distanceKm = Number(((distanceMeters as number) / 1000).toFixed(1));
      return {
        distanceKm,
        feeRs: calculateDeliveryFee(distanceKm),
        source: "routing",
      };
    } catch {
      // Try the next provider. A public routing outage must not take checkout down.
    }
  }

  // Both routing providers are unavailable. This value is calculated only from
  // server-received coordinates (never from the browser's claimed distance).
  // The 1.6 road factor plus 0.5 km buffer is intentionally conservative so a
  // temporary map outage does not turn into systematic undercharging.
  const straightLineKm = getStraightLineDistance(userLat, userLon);
  const estimatedRoadKm = Number(Math.max(straightLineKm * 1.6, straightLineKm + 0.5).toFixed(1));
  return {
    distanceKm: estimatedRoadKm,
    feeRs: calculateDeliveryFee(estimatedRoadKm),
    source: "conservative_estimate",
  };
}
