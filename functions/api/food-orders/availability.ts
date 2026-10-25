import { getFoodSlotAvailability } from "../../../lib/food/slot-capacity";
import { isBookableDate, toPublicSlotAvailability } from "../../../lib/food/slots";

export const onRequestGet: PagesFunction = async ({ request, env }) => {
  const headers = { "Cache-Control": "no-store" };
  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!isBookableDate(date)) {
    return Response.json({ error: "Choose a date within the next 30 days." }, { status: 400, headers });
  }
  if (!env.DB) {
    return Response.json({ error: "Availability is temporarily unavailable." }, { status: 503, headers });
  }
  try {
    return Response.json(toPublicSlotAvailability(await getFoodSlotAvailability(env.DB, date)), { headers });
  } catch (error) {
    console.error("[food-orders/availability] Could not load kitchen capacity", error);
    return Response.json({ error: "Could not check availability. Please retry." }, { status: 503, headers });
  }
};
