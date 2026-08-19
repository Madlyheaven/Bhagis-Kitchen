// ─── Bhagi's Kitchen — Delivery Calculation ──────────────────────────────────
// Uses browser Geolocation API to find user's coordinates.
// Uses free OSRM (Open Source Routing Machine) API for driving distance to MVSR.
// Base coordinates: MVSR Engineering College (17.3197° N, 78.5303° E).
// Fee logic: ₹18 per KM. Minimum ₹39 for distance < 2KM.

export const BASE_LAT = 17.3197;
export const BASE_LON = 78.5303;

export interface DeliveryResult {
  distanceKm: number;
  feeRs: number;
}

export function calculateDeliveryFee(distanceKm: number): number {
  if (distanceKm < 2) return 39;
  return Math.round(distanceKm * 18);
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
