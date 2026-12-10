import { db } from "@/lib/supabase";
import { askGemini } from "@/lib/gemini";
import { discountForCustomer, isIncremental } from "@/lib/guardrails";

type RankItem = {
  restaurant_id: string;
  match_score: number;
  reason: string;
  suggested_dish: string;
};

type RankResponse = {
  recommendations: RankItem[];
};

const SCHEMA = {
  type: "OBJECT",
  properties: {
    recommendations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          restaurant_id: { type: "STRING" },
          match_score: { type: "INTEGER" },
          reason: { type: "STRING" },
          suggested_dish: { type: "STRING" },
        },
        required: ["restaurant_id", "match_score", "reason", "suggested_dish"],
      },
    },
  },
  required: ["recommendations"],
};

const SYSTEM =
  "Você é o concierge do iFood Comer Fora em São Paulo. " +
  "O cliente pode estar planejando qualquer tipo de roteiro presencial: almoço executivo entre reuniões, jantar a dois, happy hour com amigos, almoço em família no fim de semana ou um passeio no shopping. " +
  "Receba o roteiro em texto livre do cliente, seu perfil e a lista real de restaurantes com campanhas ativas. " +
  "Ranqueie os restaurantes do mais adequado ao menos adequado para aquele momento, explicando em 1 frase objetiva o porquê " +
  "e sugerindo um item do cardápio informado. Nunca invente restaurantes nem percentuais de desconto. Responda apenas no JSON pedido.";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const personaId = b?.persona_id;
  const mallId = b?.mall_id;
  const planText = String(b?.plan_text ?? "").trim();

  if (!personaId || !planText) {
    return Response.json({ error: "persona_id e plan_text são obrigatórios" }, { status: 400 });
  }

  const supa = db();
  const [{ data: persona }, { data: restaurants }, { data: campaigns }, { data: history }] = await Promise.all([
    supa.from("personas").select("*").eq("id", personaId).single(),
    supa.from("restaurants").select("*").eq("comer_fora_active", true),
    supa.from("campaigns").select("*").eq("status", "active").order("created_at", { ascending: false }),
    supa.from("delivery_history").select("*").eq("persona_id", personaId),
  ]);

  if (!persona) return Response.json({ error: "persona não encontrada" }, { status: 404 });

  const filteredRestaurants = (restaurants ?? []).filter((r) => !mallId || r.mall_id === mallId);
  if (filteredRestaurants.length === 0) {
    return Response.json({ recommendations: [], ai_source: "fallback" });
  }

  const catalog = filteredRestaurants.map((r) => {
    const activeCamp = (campaigns ?? []).find((c) => c.restaurant_id === r.id) ?? null;
    const hist = (history ?? []).find((h) => h.restaurant_id === r.id);
    const orders30d = Number(hist?.orders_30d ?? 0);
    const baseDiscount = activeCamp ? Number(activeCamp.discount_percent) : 0;

    return {
      restaurant: r,
      campaign: activeCamp,
      orders_30d: orders30d,
      is_incremental: isIncremental(orders30d),
      customer_discount: discountForCustomer(baseDiscount, orders30d),
    };
  });

  const prompt =
    `Cliente: ${persona.name} (${persona.profile})\n` +
    `Roteiro / ocasião desejada: "${planText}"\n\n` +
    `Restaurantes disponíveis:\n` +
    catalog
      .map(
        (c) =>
          `- id: ${c.restaurant.id} | nome: ${c.restaurant.name} | culinária: ${c.restaurant.cuisine} | ticket médio: R$ ${c.restaurant.avg_ticket} | modo salão: ${c.restaurant.checkin_mode} | cardápio: ${JSON.stringify(c.restaurant.menu)} | campanha: ${c.campaign ? `${c.campaign.title} (${c.campaign.description})` : "sem campanha ativa"}`
      )
      .join("\n");

  let ranked: RankItem[] = [];
  let aiSource: "ai" | "cache" | "fallback" = "fallback";

  try {
    const out = await askGemini<RankResponse>({
      cacheScope: "user-recommend-v2",
      system: SYSTEM,
      prompt,
      schema: SCHEMA,
    });
    ranked = out.data.recommendations ?? [];
    aiSource = out.source;
  } catch {
    ranked = catalog.map((c, idx) => ({
      restaurant_id: c.restaurant.id,
      match_score: Math.max(60, 95 - idx * 10),
      reason: c.campaign
        ? `Campanha ativa (${c.campaign.title}) alinhada ao seu roteiro de hoje.`
        : `Boa opção de ${c.restaurant.cuisine} com ticket médio de R$ ${c.restaurant.avg_ticket}.`,
      suggested_dish: Array.isArray(c.restaurant.menu) && c.restaurant.menu[0] ? String(c.restaurant.menu[0]) : "Combo da casa",
    }));
  }

  const merged = catalog
    .map((item) => {
      const aiMatch = ranked.find((r) => r.restaurant_id === item.restaurant.id);
      return {
        ...item,
        match_score: aiMatch ? Math.min(100, Math.max(1, Number(aiMatch.match_score))) : 70,
        reason: aiMatch?.reason ?? `Opção de ${item.restaurant.cuisine} disponível para check-in via ${item.restaurant.checkin_mode}.`,
        suggested_dish:
          aiMatch?.suggested_dish ??
          (Array.isArray(item.restaurant.menu) && item.restaurant.menu[0] ? String(item.restaurant.menu[0]) : "Sugestão do chef"),
      };
    })
    .sort((a, b) => b.match_score - a.match_score);

  return Response.json({ recommendations: merged, ai_source: aiSource });
}
