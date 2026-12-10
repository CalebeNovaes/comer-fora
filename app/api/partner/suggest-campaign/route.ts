import { db } from "@/lib/supabase";
import { askGemini } from "@/lib/gemini";
import { approveDiscount, marginCeiling } from "@/lib/guardrails";

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

type Slot = { id: number; weekday: number; start_hour: number; end_hour: number; idle_percent: number };
type Draft = { title: string; description: string; slot_id: number; discount_percent: number; rationale: string };

const SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    description: { type: "STRING" },
    slot_id: { type: "INTEGER" },
    discount_percent: { type: "NUMBER" },
    rationale: { type: "STRING" },
  },
  required: ["title", "description", "slot_id", "discount_percent", "rationale"],
};

const SYSTEM =
  "Você cria campanhas do iFood Comer Fora para restaurantes parceiros (rua, polos comerciais e shoppings) em São Paulo. " +
  "Escolha a janela com mais mesas vazias, proponha um desconto percentual que atraia clientes " +
  "e escreva um título (até 60 caracteres) e uma descrição curta, em português do Brasil. " +
  "Não escreva percentuais nem valores no título ou na descrição: o sistema acrescenta o desconto aprovado. " +
  "slot_id deve ser exatamente um dos ids informados. Responda apenas no JSON pedido.";

function bestSlot(slots: Slot[]): Slot {
  return slots.reduce((a, b) => (b.idle_percent > a.idle_percent ? b : a));
}

// Plano B quando a IA falha ou estoura a cota: regra simples e previsível.
function fallbackDraft(name: string, slots: Slot[]): Draft {
  const s = bestSlot(slots);
  return {
    title: `${DIAS[s.weekday]} no ${name}: mesa te esperando`,
    description: `Desconto no salão na ${DIAS[s.weekday]}, das ${s.start_hour}h às ${s.end_hour}h.`,
    slot_id: s.id,
    discount_percent: Math.round(s.idle_percent / 6),
    rationale: "Sugestão calculada por regra (IA indisponível): quanto mais ociosa a janela, maior o desconto.",
  };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const restaurantId = body?.restaurant_id;
  if (!restaurantId) return Response.json({ error: "restaurant_id obrigatório" }, { status: 400 });

  const supa = db();
  const { data: r } = await supa.from("restaurants").select("*").eq("id", restaurantId).single();
  const { data: slotRows } = await supa.from("idle_slots").select("*").eq("restaurant_id", restaurantId);
  const slots = (slotRows ?? []) as Slot[];
  if (!r || slots.length === 0) {
    return Response.json({ error: "restaurante ou janelas não encontrados" }, { status: 404 });
  }

  const rules = {
    cmv_percent: Number(r.cmv_percent),
    min_margin_percent: Number(r.min_margin_percent),
    salon_discount_cap: Number(r.salon_discount_cap),
  };

  // A IA NÃO recebe custo nem margem: dado financeiro sensível fica só no nosso código.
  const janelas = slots
    .map((s) => `- id ${s.id}: ${DIAS[s.weekday]}, ${s.start_hour}h às ${s.end_hour}h, ${s.idle_percent}% das mesas vazias`)
    .join("\n");
  const prompt =
    `Restaurante: ${r.name} (${r.cuisine}), ticket médio R$ ${r.avg_ticket}.\n` +
    `Janelas ociosas:\n${janelas}\n\nCrie UMA campanha de salão para uma dessas janelas.`;

  let draft: Draft;
  let aiSource: "ai" | "cache" | "fallback";
  let aiError: string | undefined;
  try {
    const out = await askGemini<Draft>({ cacheScope: "suggest-campaign", system: SYSTEM, prompt, schema: SCHEMA });
    draft = out.data;
    aiSource = out.source;
  } catch (e) {
    aiError = e instanceof Error ? e.message : String(e);
    draft = fallbackDraft(r.name, slots);
    aiSource = "fallback";
  }

  // Nunca confiar na saída da IA: valida janela, tamanho dos textos e desconto.
  const slot = slots.find((s) => s.id === Number(draft.slot_id)) ?? bestSlot(slots);
  draft.slot_id = slot.id;
  draft.title = String(draft.title).slice(0, 80);
  draft.description = String(draft.description).slice(0, 240);

  const guardrail = approveDiscount(Number(draft.discount_percent), rules);

  // O texto precisa refletir o desconto APROVADO, não o que a IA pediu.
  const pct = `${guardrail.approved}%`;
  const regexPct = /\d+(?:[.,]\d+)?\s?%/g;
  const citouPercentual = /\d+(?:[.,]\d+)?\s?%/.test(draft.description);
  draft.title = draft.title.replace(regexPct, pct);
  draft.description = draft.description.replace(regexPct, pct);
  if (!citouPercentual) draft.description += ` ${pct} de desconto no salão.`;

  return Response.json({
    restaurant_id: restaurantId,
    ai_source: aiSource,
    ai_error: aiError,
    draft,
    slot,
    guardrail,
    margin_ceiling: marginCeiling(rules),
  });
}
