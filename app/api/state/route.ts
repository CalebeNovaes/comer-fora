import { db } from "@/lib/supabase";


export async function GET() {
  const supa = db();

  const [malls, restaurants, slots, campaigns, personas, checkins, feedbacks] = await Promise.all([
    supa.from("malls").select("*").order("name"),
    supa.from("restaurants").select("*").order("name"),
    supa.from("idle_slots").select("*").order("id"),
    supa.from("campaigns").select("*").eq("status", "active").order("created_at", { ascending: false }),
    supa.from("personas").select("*").order("name"),
    supa.from("checkins").select("*").order("created_at", { ascending: false }).limit(30),
    supa.from("feedbacks").select("*").order("created_at", { ascending: false }).limit(30),
  ]);

  const err =
    malls.error ||
    restaurants.error ||
    slots.error ||
    campaigns.error ||
    personas.error ||
    checkins.error ||
    feedbacks.error;

  if (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }

  return Response.json({
    malls: malls.data ?? [],
    restaurants: restaurants.data ?? [],
    idle_slots: slots.data ?? [],
    campaigns: campaigns.data ?? [],
    personas: personas.data ?? [],
    checkins: checkins.data ?? [],
    feedbacks: feedbacks.data ?? [],
  });
}
