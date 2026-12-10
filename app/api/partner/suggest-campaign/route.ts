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
  "Adapte o texto ao contexto pedido (horário ocioso, evento comemorativo ou reativação CRM), proponha um desconto percentual atrativo " +
  "e escreva um título (até 60 caracteres) e uma descrição curta (até 180 caracteres), em português do Brasil. " +
  "Não escreva percentuais nem valores no título ou na descrição: o sistema acrescenta o desconto aprovado. " +
  "slot_id deve ser exatamente um dos ids informados. Responda apenas no JSON pedido.";

function bestSlot(slots: Slot[]): Slot {
  return slots.reduce((a, b) => (b.idle_percent > a.idle_percent ? b : a));
}

function fallbackDraft(
  name: string,
  slots: Slot[],
  themeContext?: string,
  winbackSegment?: string
): Draft {
  const s = bestSlot(slots);
  if (themeContext) {
    return {
      title: `Especial no ${name}: experiência temática no salão`,
      description: `Menu comemorativo preparado para ${themeContext}, com mesa reservada e atendimento prioritário.`,
      slot_id: s.id,
      discount_percent: 20,
      rationale: "Sugestão determinística (IA indisponível): pacote temático ancorado na janela ociosa.",
    };
  }
  if (winbackSegment) {
    return {
      title: `Sentimos sua falta no ${name}`,
      description: `Convite presencial exclusivo para ${winbackSegment} com benefício direto na mesa.`,
      slot_id: s.id,
      discount_percent: 20,
      rationale: "Sugestão determinística (IA indisponível): reativação presencial em janela de baixa ocupação.",
    };
  }
  return {
    title: `${DIAS[s.weekday]} no ${name}: mesa te esperando`,
    description: `Benefício exclusivo no salão na ${DIAS[s.weekday]}, das ${s.start_hour}h às ${s.end_hour}h.`,
    slot_id: s.id,
    discount_percent: Math.round(s.idle_percent / 6),
    rationale: "Sugestão calculada por regra (IA indisponível): quanto mais ociosa a janela, maior o desconto.",
  };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const restaurantId = body?.restaurant_id;
  const themeContext = body?.theme_context ? String(body.theme_context).trim() : "";
  const winbackSegment = body?.winback_segment ? String(body.winback_segment).trim() : "";
  const preferredSlotId = body?.preferred_slot_id ? Number(body.preferred_slot_id) : null;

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

  const janelas = slots
    .map((s) => `- id ${s.id}: ${DIAS[s.weekday]}, ${s.start_hour}h às ${s.end_hour}h, ${s.idle_percent}% das mesas vazias`)
    .join("\n");

  const modeContext = themeContext
    ? `Objetivo: Criar campanha para DATA COMEMORATIVA / EVENTO -> ${themeContext}.`
    : winbackSegment
      ? `Objetivo: Criar mensagem de REATIVAÇÃO CRM / WIN-BACK para o público -> ${winbackSegment}.`
      : `Objetivo: Preencher a janela ociosa com maior ociosidade no salão.`;

  const cacheScope = themeContext
    ? "suggest-event-v1"
    : winbackSegment
      ? "suggest-winback-v1"
      : "suggest-campaign-v2";

  const prompt =
    `Restaurante: ${r.name} (${r.cuisine}), ticket médio R$ ${r.avg_ticket}.\n` +
    `${modeContext}\n` +
    `Janelas ociosas disponíveis:\n${janelas}\n\nCrie UMA campanha de salão objetiva e atrativa.`;

  let draft: Draft;
  let aiSource: "ai" | "cache" | "fallback";
  let aiError: string | undefined;
  try {
    const out = await askGemini<Draft>({ cacheScope, system: SYSTEM, prompt, schema: SCHEMA });
    draft = out.data;
    aiSource = out.source;
  } catch (e) {
    aiError = e instanceof Error ? e.message : String(e);
    draft = fallbackDraft(r.name, slots, themeContext, winbackSegment);
    aiSource = "fallback";
  }

  const chosenSlot =
    (preferredSlotId ? slots.find((s) => s.id === preferredSlotId) : null) ??
    slots.find((s) => s.id === Number(draft.slot_id)) ??
    bestSlot(slots);

  draft.slot_id = chosenSlot.id;
  draft.title = String(draft.title).slice(0, 80);
  draft.description = String(draft.description).slice(0, 220);

  const guardrail = approveDiscount(Number(draft.discount_percent), rules);

  const pct = `${guardrail.approved}%`;
  const regexPct = /\d+(?:[.,]\d+)?\s?%/g;
  const citouPercentual = /\d+(?:[.,]\d+)?\s?%/.test(draft.description);
  draft.title = draft.title.replace(regexPct, pct);
  draft.description = draft.description.replace(regexPct, pct);
  if (!citouPercentual && !themeContext && !winbackSegment) {
    draft.description += ` ${pct} de desconto no salão.`;
  }

  return Response.json({
    restaurant_id: restaurantId,
    ai_source: aiSource,
    ai_error: aiError,
    draft,
    slot: chosenSlot,
    guardrail,
    margin_ceiling: marginCeiling(rules),
  });
}