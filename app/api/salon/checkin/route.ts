import { db } from "@/lib/supabase";
import { approveDiscount, discountForCustomer, isIncremental } from "@/lib/guardrails";
import { DEFAULT_CALENDAR_EVENTS } from "@/lib/seasonalEngine";

function maskPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const ddd = `(${digits.slice(0, 2)}) `;
  const last4 = digits.slice(-4);
  return `${ddd}9****-${last4}`;
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.restaurant_id || !b?.persona_id) {
    return Response.json({ error: "restaurant_id e persona_id são obrigatórios" }, { status: 400 });
  }

  const optIn = Boolean(b.phone_optin);
  const masked = optIn ? maskPhone(String(b.phone ?? "")) : null;
  if (optIn && !masked) {
    return Response.json(
      { error: "Informe um celular válido com DDD (10 ou 11 dígitos) para ativar o Giftback." },
      { status: 400 }
    );
  }

  const supa = db();

  // Antifraude: impede múltiplos check-ins do mesmo cliente na mesma loja dentro de 2 horas
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const { data: recentDuplicate } = await supa
    .from("checkins")
    .select("id, created_at")
    .eq("restaurant_id", b.restaurant_id)
    .eq("persona_id", b.persona_id)
    .gte("created_at", twoHoursAgo)
    .limit(1)
    .maybeSingle();

  if (recentDuplicate) {
    return Response.json(
      {
        error:
          "Antifraude ativo: este cliente já possui um check-in validado nesta loja nas últimas 2 horas.",
      },
      { status: 409 }
    );
  }

  const [{ data: restaurant }, { data: campaign }, { data: hist }] = await Promise.all([
    supa.from("restaurants").select("*").eq("id", b.restaurant_id).single(),
    b.campaign_id
      ? supa.from("campaigns").select("*").eq("id", b.campaign_id).maybeSingle()
      : b.calendar_event_id
        ? Promise.resolve({ data: null })
        : supa
            .from("campaigns")
            .select("*")
            .eq("restaurant_id", b.restaurant_id)
            .eq("status", "active")
            .limit(1)
            .maybeSingle(),
    supa
      .from("delivery_history")
      .select("orders_30d")
      .eq("persona_id", b.persona_id)
      .eq("restaurant_id", b.restaurant_id)
      .maybeSingle(),
  ]);

  if (!restaurant) return Response.json({ error: "restaurante não encontrado" }, { status: 404 });
  if (!restaurant.comer_fora_active) {
    return Response.json(
      { error: "Este restaurante pausou a operação no Comer Fora." },
      { status: 400 }
    );
  }

  const rules = {
    cmv_percent: Number(restaurant.cmv_percent),
    min_margin_percent: Number(restaurant.min_margin_percent),
    salon_discount_cap: Number(restaurant.salon_discount_cap),
  };

  let rawBaseDiscount = 0;
  if (campaign) {
    rawBaseDiscount = Number(campaign.discount_percent);
  } else if (b.calendar_event_id) {
    const calEvent = DEFAULT_CALENDAR_EVENTS.find((ev) => ev.id === b.calendar_event_id);
    rawBaseDiscount = calEvent ? Number(calEvent.discountPercent) : 0;
  }

  // Guardrail também atua no resgate (fonte única da verdade no servidor)
  const approvedCampaignDiscount = approveDiscount(rawBaseDiscount, rules).approved;
  const orders30d = Number(hist?.orders_30d ?? 0);
  const incremental = isIncremental(orders30d);
  const appliedDiscount = discountForCustomer(approvedCampaignDiscount, orders30d);

  const mode = b.mode === "totem" || b.mode === "qrcode" ? b.mode : restaurant.checkin_mode;
  const partySize = Math.min(30, Math.max(1, Number(b.party_size ?? 2)));

  const { data: checkin, error } = await supa
    .from("checkins")
    .insert({
      restaurant_id: restaurant.id,
      campaign_id: campaign?.id ?? null,
      persona_id: b.persona_id,
      mode,
      party_size: partySize,
      phone_masked: masked,
      phone_optin: optIn && Boolean(masked),
      is_incremental: incremental,
      giftback_cents: 0,
    })
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({
    checkin,
    applied_discount: appliedDiscount,
    approved_campaign_discount: approvedCampaignDiscount,
    is_incremental: incremental,
    orders_30d: orders30d,
  });
}