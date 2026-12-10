import { db } from "@/lib/supabase";
import { approveDiscount } from "@/lib/guardrails";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.restaurant_id || !b?.title) {
    return Response.json({ error: "restaurant_id e title são obrigatórios" }, { status: 400 });
  }

  const supa = db();
  const { data: r } = await supa.from("restaurants").select("*").eq("id", b.restaurant_id).single();
  if (!r) return Response.json({ error: "restaurante não encontrado" }, { status: 404 });

  const rules = {
    cmv_percent: Number(r.cmv_percent),
    min_margin_percent: Number(r.min_margin_percent),
    salon_discount_cap: Number(r.salon_discount_cap),
  };
  const requested = Number(b.requested_discount);
  const decision = approveDiscount(requested, rules);

  const source = b.source === "fallback" ? "fallback" : b.source === "manual" ? "manual" : "ai";

  const { data, error } = await supa
    .from("campaigns")
    .insert({
      restaurant_id: r.id,
      title: String(b.title).slice(0, 80),
      description: String(b.description ?? "").slice(0, 240),
      slot_id: b.slot_id ?? null,
      discount_percent: decision.approved,
      ai_discount_percent: Number.isFinite(requested) ? requested : null,
      guardrail_applied: decision.applied,
      source,
      status: "active",
    })
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ campaign: data, guardrail: decision });
}
