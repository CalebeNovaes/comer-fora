import { db } from "../../../lib/supabase";

export async function GET() {
  const { data, error } = await db()
    .from("restaurants")
    .select("id,name,comer_fora_active");
  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
  return Response.json({ ok: true, restaurants: data });
}
