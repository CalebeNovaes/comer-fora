import { db } from "@/lib/supabase";

export async function POST() {
  const supa = db();

  // Remove feedbacks e check-ins gerados durante testes
  const { error: fbErr } = await supa.from("feedbacks").delete().gte("rating", 0);
  if (fbErr) return Response.json({ error: fbErr.message }, { status: 500 });

  const { error: ckErr } = await supa.from("checkins").delete().gte("party_size", 0);
  if (ckErr) return Response.json({ error: ckErr.message }, { status: 500 });

  // Remove campanhas criadas ao vivo durante a demo (mantém apenas seed original)
  const { error: campErr } = await supa
    .from("campaigns")
    .delete()
    .neq("source", "seed");
  if (campErr) return Response.json({ error: campErr.message }, { status: 500 });

  // Reativa todas as lojas no Comer Fora
  const { error: restErr } = await supa
    .from("restaurants")
    .update({ comer_fora_active: true })
    .neq("id", "");
  if (restErr) return Response.json({ error: restErr.message }, { status: 500 });

  return Response.json({ ok: true });
}