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

  const validSources = ["ai", "cache", "fallback", "manual", "ai-seasonal-planner", "ai-winback-crm"];
  const source = validSources.includes(b.source) ? b.source : "ai";
  const kind = b.kind === "event" || b.kind === "winback" ? b.kind : "idle";
  const seasonId = b.season_id ? String(b.season_id) : "default";
  const maxSpots = b.max_spots ? Math.min(100, Math.max(2, Number(b.max_spots))) : null;
  const eventDateLabel = b.event_date_label ? String(b.event_date_label).slice(0, 80) : null;
  const cleanTitle = String(b.title).replace(/^\[(EVENTO:[a-z]+|WINBACK)\]\s*/i, "").slice(0, 80);

  const basePayload = {
    restaurant_id: r.id,
    title: cleanTitle,
    description: String(b.description ?? "").slice(0, 260),
    slot_id: b.slot_id ?? null,
    discount_percent: decision.approved,
    ai_discount_percent: Number.isFinite(requested) ? requested : null,
    guardrail_applied: decision.applied,
    source,
    status: "active",
  };

  // Tenta inserir com colunas estruturadas (kind, season_id, max_spots, event_date_label)
  let { data, error } = await supa
    .from("campaigns")
    .insert({
      ...basePayload,
      kind,
      season_id: seasonId,
      max_spots: maxSpots,
      event_date_label: eventDateLabel,
    })
    .select()
    .single();

  // Retrocompatibilidade caso a migration SQL ainda não tenha sido executada
  if (error && (error.code === "42703" || error.message.includes("column"))) {
    const legacyTitle =
      kind === "event"
        ? `[EVENTO:${seasonId}] ${cleanTitle}`
        : kind === "winback"
          ? `[WINBACK] ${cleanTitle}`
          : cleanTitle;

    const retry = await supa
      .from("campaigns")
      .insert({
        ...basePayload,
        title: legacyTitle.slice(0, 80),
      })
      .select()
      .single();

    data = retry.data;
    error = retry.error;
  }

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ campaign: data, guardrail: decision });
}