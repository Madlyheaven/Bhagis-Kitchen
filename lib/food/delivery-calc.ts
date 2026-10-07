// ─── Bhagi's Kitchen — Delivery Calculation ──────────────────────────────────
// Uses browser Geolocation API to find user's coordinates.
// Uses free OSRM (Open Source Routing Machine) API for driving distance.
// Base coordinates: Bhagi's Kitchen — Ravi Prakash Plot (17.2854242° N, 78.5349562° E).
//
// Door-delivery fee slabs:
//   0–1,000 m       → ₹35
//   1,001–2,000 m   → ₹50
//   2,001–3,000 m   → ₹65, and so on.

export const BASE_LAT = 17.2854242;
export const BASE_LON = 78.5349562;

export interface DeliveryResult {
  distanceKm: number;
  distanceMeters: number;
  feeRs: number;
  source: "routing" | "conservative_estimate";
}

export function calculateDeliveryFee(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return 0;
  const distanceMeters = Math.max(0, Math.round(distanceKm * 1000));
  const startedKilometres = Math.max(1, Math.ceil(distanceMeters / 1000));
  return 35 + (startedKilometres - 1) * 15;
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
    (2 * earthRadiusKm * Math.asin(Math.sqrt(haversine))).toFixed(3),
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
      const verifiedDistanceMeters = Math.round(distanceMeters as number);
      const exactDistanceKm = verifiedDistanceMeters / 1000;
      return {
        distanceKm: Number(exactDistanceKm.toFixed(2)),
        distanceMeters: verifiedDistanceMeters,
        feeRs: calculateDeliveryFee(exactDistanceKm),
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
  const estimatedRoadKm = Math.max(straightLineKm * 1.6, straightLineKm + 0.5);
  const estimatedDistanceMeters = Math.round(estimatedRoadKm * 1000);
  return {
    distanceKm: Number((estimatedDistanceMeters / 1000).toFixed(2)),
    distanceMeters: estimatedDistanceMeters,
    feeRs: calculateDeliveryFee(estimatedDistanceMeters / 1000),
    source: "conservative_estimate",
  };
}
