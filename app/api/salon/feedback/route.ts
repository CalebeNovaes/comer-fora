import { db } from "@/lib/supabase";
import { askGemini } from "@/lib/gemini";
import { giftbackCents } from "@/lib/guardrails";

type FeedbackAnalysis = {
  sentiment: "positivo" | "neutro" | "negativo";
  action: string;
};

const SCHEMA = {
  type: "OBJECT",
  properties: {
    sentiment: { type: "STRING", enum: ["positivo", "neutro", "negativo"] },
    action: { type: "STRING" },
  },
  required: ["sentiment", "action"],
};

const SYSTEM =
  "Você analisa avaliações pós-consumo do iFood Comer Fora. " +
  "Classifique o sentimento (positivo, neutro ou negativo) e defina uma ação automática de CRM/operação em até 90 caracteres " +
  "(ex.: 'Ativar gatilho de recompra em 15 dias' para nota alta, ou 'Alertar gerente e liberar voucher de retorno' para nota baixa). " +
  "Responda apenas no JSON pedido.";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const checkinId = b?.checkin_id;
  const rating = Math.min(5, Math.max(1, Number(b?.rating ?? 5)));
  const comment = String(b?.comment ?? "").trim();

  if (!checkinId) return Response.json({ error: "checkin_id obrigatório" }, { status: 400 });

  const supa = db();

  // Idempotência: impede crédito duplicado de Giftback no mesmo check-in
  const { data: existingFeedback } = await supa
    .from("feedbacks")
    .select("*")
    .eq("checkin_id", checkinId)
    .maybeSingle();

  const { data: checkin } = await supa.from("checkins").select("*").eq("id", checkinId).single();
  if (!checkin) return Response.json({ error: "check-in não encontrado" }, { status: 404 });

  if (existingFeedback) {
    return Response.json({
      feedback: existingFeedback,
      giftback_cents: Number(checkin.giftback_cents ?? 0),
      ai_source: existingFeedback.source,
      already_submitted: true,
    });
  }

  const { data: restaurant } = await supa
    .from("restaurants")
    .select("*")
    .eq("id", checkin.restaurant_id)
    .single();
  if (!restaurant) return Response.json({ error: "restaurante não encontrado" }, { status: 404 });

  const rules = {
    cmv_percent: Number(restaurant.cmv_percent),
    min_margin_percent: Number(restaurant.min_margin_percent),
    salon_discount_cap: Number(restaurant.salon_discount_cap),
  };
  const gbCents = giftbackCents(rating, Number(restaurant.avg_ticket), rules);

  let analysis: FeedbackAnalysis;
  let source: "ai" | "cache" | "fallback" = "fallback";

  try {
    const prompt = `Restaurante: ${restaurant.name} | Nota: ${rating}/5 | Comentário: "${comment || "Sem comentário escrito"}" | Giftback gerado: R$ ${(gbCents / 100).toFixed(2)}`;
    const out = await askGemini<FeedbackAnalysis>({
      cacheScope: "salon-feedback",
      system: SYSTEM,
      prompt,
      schema: SCHEMA,
    });
    analysis = out.data;
    source = out.source;
  } catch {
    analysis =
      rating >= 4
        ? { sentiment: "positivo", action: "Creditar Giftback e agendar lembrete de retorno em 15 dias" }
        : rating <= 2
          ? { sentiment: "negativo", action: "Abrir alerta operacional e enviar Giftback de recuperação" }
          : { sentiment: "neutro", action: "Registrar feedback no painel do parceiro" };
  }

  await supa.from("checkins").update({ giftback_cents: gbCents }).eq("id", checkin.id);

  const { data: feedback, error } = await supa
    .from("feedbacks")
    .insert({
      checkin_id: checkin.id,
      rating,
      comment: comment.slice(0, 300),
      sentiment: analysis.sentiment,
      action: analysis.action.slice(0, 140),
      source,
    })
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({
    feedback,
    giftback_cents: gbCents,
    ai_source: source,
  });
}