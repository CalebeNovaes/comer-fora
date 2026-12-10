import { db } from "@/lib/supabase";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.restaurant_id) {
    return Response.json({ error: "restaurant_id obrigatório" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof b.comer_fora_active === "boolean") {
    updates.comer_fora_active = b.comer_fora_active;
  }
  if (b.checkin_mode === "totem" || b.checkin_mode === "qrcode") {
    updates.checkin_mode = b.checkin_mode;
  }

  if (Object.keys(updates).length === 0) {
    return Response.json({ error: "nenhum campo válido para atualizar" }, { status: 400 });
  }

  const { data, error } = await db()
    .from("restaurants")
    .update(updates)
    .eq("id", b.restaurant_id)
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ restaurant: data });
}
