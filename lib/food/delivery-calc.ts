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
  try {
    // OSRM expects coordinates as lon,lat
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${userLon},${userLat};${BASE_LON},${BASE_LAT}?overview=false`
    );
    if (!response.ok) return null;
    
    const data = await response.json();
    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      return null;
    }

    // Distance is returned in meters
    const distanceMeters = data.routes[0].distance;
    const distanceKm = Number((distanceMeters / 1000).toFixed(1));
    const feeRs = calculateDeliveryFee(distanceKm);

    return { distanceKm, feeRs };
  } catch (error) {
    console.error("Failed to calculate distance", error);
    return null;
  }
}
