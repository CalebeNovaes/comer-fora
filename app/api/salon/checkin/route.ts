import { db } from "@/lib/supabase";
import { discountForCustomer, isIncremental } from "@/lib/guardrails";

function maskPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const ddd = digits.length >= 10 ? `(${digits.slice(0, 2)}) ` : "";
  const last4 = digits.slice(-4);
  return `${ddd}9****-${last4}`;
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.restaurant_id || !b?.persona_id) {
    return Response.json({ error: "restaurant_id e persona_id são obrigatórios" }, { status: 400 });
  }

  const supa = db();
  const [{ data: restaurant }, { data: campaign }, { data: hist }] = await Promise.all([
    supa.from("restaurants").select("*").eq("id", b.restaurant_id).single(),
    b.campaign_id
      ? supa.from("campaigns").select("*").eq("id", b.campaign_id).maybeSingle()
      : supa.from("campaigns").select("*").eq("restaurant_id", b.restaurant_id).eq("status", "active").limit(1).maybeSingle(),
    supa
      .from("delivery_history")
      .select("orders_30d")
      .eq("persona_id", b.persona_id)
      .eq("restaurant_id", b.restaurant_id)
      .maybeSingle(),
  ]);

  if (!restaurant) return Response.json({ error: "restaurante não encontrado" }, { status: 404 });

  const orders30d = Number(hist?.orders_30d ?? 0);
  const incremental = isIncremental(orders30d);
  const baseDiscount = campaign ? Number(campaign.discount_percent) : 0;
  const appliedDiscount = discountForCustomer(baseDiscount, orders30d);

  const optIn = Boolean(b.phone_optin);
  const masked = optIn && b.phone ? maskPhone(String(b.phone)) : null;
  const mode = b.mode === "totem" || b.mode === "qrcode" ? b.mode : restaurant.checkin_mode;
  const partySize = Math.min(12, Math.max(1, Number(b.party_size ?? 2)));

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
    is_incremental: incremental,
    orders_30d: orders30d,
  });
}
