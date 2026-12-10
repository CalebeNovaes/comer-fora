"use client";

import { useEffect, useState, useCallback } from "react";

type Mall = { id: string; name: string; neighborhood: string };
type Restaurant = {
  id: string;
  mall_id: string;
  name: string;
  cuisine: string;
  avg_ticket: number;
  cmv_percent: number;
  min_margin_percent: number;
  salon_discount_cap: number;
  checkin_mode: "totem" | "qrcode";
  comer_fora_active: boolean;
  menu: string[];
};
type IdleSlot = {
  id: number;
  restaurant_id: string;
  weekday: number;
  start_hour: number;
  end_hour: number;
  idle_percent: number;
};
type Campaign = {
  id: string;
  restaurant_id: string;
  title: string;
  description: string;
  slot_id: number | null;
  discount_percent: number;
  ai_discount_percent: number;
  guardrail_applied: boolean;
  source: string;
  status: string;
  created_at: string;
};
type Persona = { id: string; name: string; profile: string };
type Checkin = {
  id: string;
  restaurant_id: string;
  campaign_id: string | null;
  persona_id: string;
  mode: "totem" | "qrcode";
  party_size: number;
  phone_masked: string | null;
  phone_optin: boolean;
  is_incremental: boolean;
  giftback_cents: number;
  created_at: string;
};
type Feedback = {
  id: string;
  checkin_id: string;
  rating: number;
  comment: string;
  sentiment: string;
  action: string;
  source: string;
  created_at: string;
};

type Recommendation = {
  restaurant: Restaurant;
  campaign: Campaign | null;
  orders_30d: number;
  is_incremental: boolean;
  customer_discount: number;
  match_score: number;
  reason: string;
  suggested_dish: string;
};

type GuardrailDecision = {
  requested: number;
  approved: number;
  applied: boolean;
  reasons: string[];
};

const DIAS_SEMANA = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

function IFoodLogo({ className = "h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 72" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="iFood">
      <text
        x="4"
        y="44"
        fill="#EA1D2C"
        fontFamily="var(--font-jakarta), system-ui, sans-serif"
        fontWeight="800"
        fontSize="44"
        letterSpacing="-2"
      >
        iFood
      </text>
      <path
        d="M16 52C34 65 74 66 98 51"
        stroke="#EA1D2C"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M89 47L101 50L95 61"
        stroke="#EA1D2C"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StickerBadge({ src, alt, fallbackLabel }: { src: string; alt: string; fallbackLabel: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#141416] border border-white/15 shadow-lg overflow-hidden flex items-center justify-center shrink-0">
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain p-1"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-2">
          <span className="w-3 h-3 rounded-full bg-[#EA1D2C] animate-ping mb-1.5" />
          <span className="text-[10px] font-bold text-white/90 leading-tight">{fallbackLabel}</span>
        </div>
      )}
    </div>
  );
}

export default function ComerForaApp() {
  const [tab, setTab] = useState<"partner" | "user">("partner");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [malls, setMalls] = useState<Mall[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [slots, setSlots] = useState<IdleSlot[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);

  // Partner state
  const [selectedRestId, setSelectedRestId] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [desiredDiscount, setDesiredDiscount] = useState(40);
  const [generatingCamp, setGeneratingCamp] = useState(false);
  const [lastCampOutput, setLastCampOutput] = useState<{
    campaign: Campaign;
    guardrail: GuardrailDecision;
    rationale?: string;
    ai_source?: string;
  } | null>(null);

  // User state
  const [selectedPersonaId, setSelectedPersonaId] = useState("");
  const [selectedMallId, setSelectedMallId] = useState("");
  const [planText, setPlanText] = useState("Vou ao cinema às 16h e quero almoçar algo rápido antes sem gastar muito.");
  const [recommending, setRecommending] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recSource, setRecSource] = useState<string | null>(null);

  // Salon Check-in & Feedback state
  const [activeRec, setActiveRec] = useState<Recommendation | null>(null);
  const [partySize, setPartySize] = useState(2);
  const [phone, setPhone] = useState("11987654321");
  const [phoneOptin, setPhoneOptin] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [lastCheckin, setLastCheckin] = useState<{
    checkin: Checkin;
    applied_discount: number;
    is_incremental: boolean;
    orders_30d: number;
    restaurant_name: string;
    code: string;
  } | null>(null);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("Atendimento ágil no salão, prato impecável e desconto aplicado na hora!");
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{ feedback: Feedback; giftback_cents: number } | null>(null);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao carregar estado");

      setMalls(data.malls || []);
      setRestaurants(data.restaurants || []);
      setSlots(data.idle_slots || []);
      setCampaigns(data.campaigns || []);
      setPersonas(data.personas || []);
      setCheckins(data.checkins || []);
      setFeedbacks(data.feedbacks || []);

      if (data.restaurants?.length && !selectedRestId) {
        const firstRest = data.restaurants[0];
        setSelectedRestId(firstRest.id);
        const firstSlot = (data.idle_slots || []).find((s: IdleSlot) => s.restaurant_id === firstRest.id);
        if (firstSlot) setSelectedSlotId(firstSlot.id);
      }
      if (data.personas?.length && !selectedPersonaId) {
        setSelectedPersonaId(data.personas[0].id);
      }
      if (data.malls?.length && !selectedMallId) {
        setSelectedMallId(data.malls[0].id);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }, [selectedRestId, selectedPersonaId, selectedMallId]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const currentRest = restaurants.find((r) => r.id === selectedRestId) || restaurants[0];
  const restSlots = slots.filter((s) => s.restaurant_id === currentRest?.id);
  const restCampaigns = campaigns.filter((c) => c.restaurant_id === currentRest?.id);

  const marginCeiling = currentRest
    ? Math.max(0, 100 - Number(currentRest.cmv_percent) - Number(currentRest.min_margin_percent))
    : 0;
  const effectiveCap = currentRest
    ? Math.min(marginCeiling, Number(currentRest.salon_discount_cap))
    : 0;
  const willTriggerGuardrail = desiredDiscount > effectiveCap;

  async function handleConfigUpdate(updates: { comer_fora_active?: boolean; checkin_mode?: "totem" | "qrcode" }) {
    if (!currentRest) return;
    setError(null);
    const res = await fetch("/api/partner/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant_id: currentRest.id, ...updates }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Falha ao atualizar configuração");
      return;
    }
    await loadState();
  }

  async function handleGenerateCampaign() {
    if (!currentRest) return;
    setGeneratingCamp(true);
    setError(null);
    setLastCampOutput(null);
    try {
      const sugRes = await fetch("/api/partner/suggest-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurant_id: currentRest.id }),
      });
      const sug = await sugRes.json();
      if (!sugRes.ok) throw new Error(sug.error || "Erro ao sugerir campanha");

      const chosenSlotId = restSlots.some((s) => s.id === selectedSlotId) ? selectedSlotId : sug.draft.slot_id;
      const pubRes = await fetch("/api/partner/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          title: sug.draft.title,
          description: sug.draft.description,
          slot_id: chosenSlotId,
          requested_discount: Number(desiredDiscount),
          source: sug.ai_source,
        }),
      });
      const pub = await pubRes.json();
      if (!pubRes.ok) throw new Error(pub.error || "Erro ao publicar campanha");

      setLastCampOutput({
        campaign: pub.campaign,
        guardrail: pub.guardrail,
        rationale: sug.draft.rationale,
        ai_source: sug.ai_source,
      });
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao gerar campanha");
    } finally {
      setGeneratingCamp(false);
    }
  }

  async function handleRecommend() {
    if (!selectedPersonaId || !planText.trim()) return;
    setRecommending(true);
    setError(null);
    setActiveRec(null);
    setLastCheckin(null);
    setLastFeedback(null);
    try {
      const res = await fetch("/api/user/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona_id: selectedPersonaId,
          mall_id: selectedMallId || undefined,
          plan_text: planText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao buscar recomendações");
      setRecommendations(data.recommendations || []);
      setRecSource(data.ai_source || null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao buscar recomendações");
    } finally {
      setRecommending(false);
    }
  }

  async function handleCheckin() {
    if (!activeRec || !selectedPersonaId) return;
    setCheckingIn(true);
    setError(null);
    setLastFeedback(null);
    try {
      const res = await fetch("/api/salon/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: activeRec.restaurant.id,
          campaign_id: activeRec.campaign?.id || null,
          persona_id: selectedPersonaId,
          mode: activeRec.restaurant.checkin_mode,
          party_size: partySize,
          phone,
          phone_optin: phoneOptin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao realizar check-in");
      setLastCheckin({
        ...data,
        restaurant_name: activeRec.restaurant.name,
        code: `IFD-${Math.floor(100 + Math.random() * 899)}`,
      });
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro no check-in");
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleFeedback() {
    if (!lastCheckin) return;
    setSendingFeedback(true);
    setError(null);
    try {
      const res = await fetch("/api/salon/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkin_id: lastCheckin.checkin.id,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao enviar avaliação");
      setLastFeedback(data);
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro na avaliação");
    } finally {
      setSendingFeedback(false);
    }
  }

  const totalCheckins = checkins.length;
  const incrementalCount = checkins.filter((c) => c.is_incremental).length;
  const incrementalPct = totalCheckins > 0 ? Math.round((incrementalCount / totalCheckins) * 100) : 0;
  const totalGiftback = checkins.reduce((acc, c) => acc + Number(c.giftback_cents || 0), 0) / 100;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F7F8] flex flex-col items-center justify-center gap-3">
        <IFoodLogo className="h-12 animate-pulse" />
        <p className="text-sm font-medium text-zinc-500">Conectando ao ecossistema Comer Fora...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F8] text-[#1A1A1A] pb-16">
      {/* Top Navigation Bar — Clean White iFood Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EBEBED]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <IFoodLogo className="h-9 w-auto" />
            <div className="h-6 w-[1px] bg-zinc-200 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="bg-[#FFF0F1] text-[#EA1D2C] border border-[#EA1D2C]/20 text-xs font-extrabold px-2.5 py-1 rounded-full tracking-tight">
                Comer Fora
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                IA + Guardrails Ativos
              </span>
            </div>
          </div>

          {/* Segmented Switcher */}
          <div className="flex items-center bg-[#F2F2F4] p-1 rounded-full border border-zinc-200/80">
            <button
              onClick={() => setTab("partner")}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                tab === "partner"
                  ? "bg-[#EA1D2C] text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <span>Portal do Parceiro</span>
            </button>
            <button
              onClick={() => setTab("user")}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                tab === "user"
                  ? "bg-[#EA1D2C] text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              <span>App do Cliente</span>
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-4">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-xs font-bold underline ml-4">
              Fechar
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {tab === "partner" ? (
          <>
            {/* Partner Hero Banner with Partner GIF */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#18181B] via-[#22191B] to-[#3B1217] text-white p-6 sm:p-8 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-red-200">
                    <span>iFood para Restaurantes • Operação de Salão</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Preencha mesas ociosas sem corroer sua margem
                  </h1>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    A IA identifica as janelas de menor movimento no shopping e sugere ofertas inteligentes, enquanto o motor determinístico trava qualquer desconto acima do seu limite de CMV.
                  </p>
                </div>

                <div className="flex items-center gap-4 self-start sm:self-center">
                  <StickerBadge
                    src="/sticker-parceiro.gif"
                    alt="GIF Parceiros iFood"
                    fallbackLabel="Parceiro iFood"
                  />
                </div>
              </div>
            </section>

            {/* Bento KPI Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <p className="text-xs font-semibold text-zinc-500">Check-ins no Salão</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl sm:text-3xl font-extrabold text-zinc-900">{totalCheckins}</span>
                  <span className="text-[11px] font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                    Tempo real
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <p className="text-xs font-semibold text-zinc-500">Demanda Incremental</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#00A268]">{incrementalPct}%</span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    {incrementalCount} novos no salão
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <p className="text-xs font-semibold text-zinc-500">Giftback Gerado</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#EA1D2C]">
                    R$ {totalGiftback.toFixed(2)}
                  </span>
                  <span className="text-[11px] font-bold text-red-700 bg-[#FFF0F1] px-2 py-0.5 rounded-full">
                    Retenção CRM
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <p className="text-xs font-semibold text-zinc-500">Teto Seguro da Loja</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl sm:text-3xl font-extrabold text-zinc-900">{effectiveCap}%</span>
                  <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                    Margem mín. {currentRest?.min_margin_percent ?? 0}%
                  </span>
                </div>
              </div>
            </section>

            {/* Restaurant Selector Pills */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                  Selecione o Restaurante Parceiro
                </h2>
                <span className="text-xs text-zinc-400">{restaurants.length} unidades integradas</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {restaurants.map((r) => {
                  const mall = malls.find((m) => m.id === r.mall_id);
                  const isSelected = r.id === currentRest?.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSelectedRestId(r.id);
                        const first = slots.find((s) => s.restaurant_id === r.id);
                        setSelectedSlotId(first ? first.id : null);
                        setLastCampOutput(null);
                      }}
                      className={`text-left p-4 rounded-2xl border transition-all ${
                        isSelected
                          ? "bg-white border-[#EA1D2C] ring-2 ring-[#EA1D2C]/15 shadow-md"
                          : "bg-white border-[#EBEBED] hover:border-zinc-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            r.comer_fora_active ? "bg-emerald-500" : "bg-zinc-300"
                          }`}
                        />
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                          {r.checkin_mode}
                        </span>
                      </div>
                      <p className="font-bold text-sm text-zinc-900 truncate">{r.name}</p>
                      <p className="text-xs text-zinc-500 truncate">{mall?.name || r.cuisine}</p>
                      <p className="text-[11px] font-semibold text-[#EA1D2C] mt-2">
                        Teto {r.salon_discount_cap}% • CMV {r.cmv_percent}%
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Main Partner Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 8 cols: Config & AI Guardrail Studio */}
              <div className="lg:col-span-8 space-y-6">
                {/* Store Operation Card */}
                {currentRest && (
                  <section className="bg-white p-6 rounded-3xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-4">
                      <div>
                        <h3 className="text-lg font-extrabold text-zinc-900">{currentRest.name}</h3>
                        <p className="text-xs text-zinc-500">
                          {currentRest.cuisine} • Ticket Médio R$ {Number(currentRest.avg_ticket).toFixed(2)}
                        </p>
                      </div>

                      <button
                        onClick={() => handleConfigUpdate({ comer_fora_active: !currentRest.comer_fora_active })}
                        className={`flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-extrabold transition ${
                          currentRest.comer_fora_active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            currentRest.comer_fora_active ? "bg-emerald-500" : "bg-zinc-400"
                          }`}
                        />
                        {currentRest.comer_fora_active ? "Loja Visível no Comer Fora" : "Loja Pausada"}
                      </button>
                    </div>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
                        Fluxo de Validação Presencial no Salão
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          onClick={() => handleConfigUpdate({ checkin_mode: "totem" })}
                          className={`p-4 rounded-2xl border text-left transition ${
                            currentRest.checkin_mode === "totem"
                              ? "border-[#EA1D2C] bg-[#FFF0F1]/60"
                              : "border-zinc-200 hover:bg-zinc-50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-sm text-zinc-900">Totem / Balcão</span>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                currentRest.checkin_mode === "totem"
                                  ? "border-[#EA1D2C] bg-[#EA1D2C]"
                                  : "border-zinc-300"
                              }`}
                            >
                              {currentRest.checkin_mode === "totem" && (
                                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                              )}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 mt-1">
                            Ideal para praça de alimentação: gera código rápido de balcão e captura celular opt-in.
                          </p>
                        </button>

                        <button
                          onClick={() => handleConfigUpdate({ checkin_mode: "qrcode" })}
                          className={`p-4 rounded-2xl border text-left transition ${
                            currentRest.checkin_mode === "qrcode"
                              ? "border-[#EA1D2C] bg-[#FFF0F1]/60"
                              : "border-zinc-200 hover:bg-zinc-50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-sm text-zinc-900">QR Code na Mesa</span>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                currentRest.checkin_mode === "qrcode"
                                  ? "border-[#EA1D2C] bg-[#EA1D2C]"
                                  : "border-zinc-300"
                              }`}
                            >
                              {currentRest.checkin_mode === "qrcode" && (
                                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                              )}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 mt-1">
                            Ideal para salão próprio: valida desconto direto na mesa e libera Giftback ao final.
                          </p>
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* AI Campaign + Guardrail Simulator */}
                <section className="bg-white p-6 rounded-3xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                        Gemini Flash + Motor Determinístico
                      </span>
                      <h3 className="text-lg font-extrabold text-zinc-900 mt-0.5">
                        Criar Campanha para Horário Ocioso
                      </h3>
                    </div>
                    <span className="text-xs font-semibold bg-zinc-100 text-zinc-700 px-3 py-1 rounded-full">
                      CMV {currentRest?.cmv_percent}% • Margem Mín. {currentRest?.min_margin_percent}%
                    </span>
                  </div>

                  {/* Visual Idle Slots */}
                  <div>
                    <label className="block text-xs font-bold text-zinc-600 mb-2">
                      1. Escolha a janela ociosa detectada no shopping:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {restSlots.map((s) => {
                        const active = s.id === selectedSlotId;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedSlotId(s.id)}
                            className={`p-3.5 rounded-2xl border text-left transition ${
                              active
                                ? "border-[#EA1D2C] bg-[#FFF0F1]/50"
                                : "border-zinc-200 hover:border-zinc-300"
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>
                                {DIAS_SEMANA[Number(s.weekday)] ?? `Dia ${s.weekday}`} • {s.start_hour}h–{s.end_hour}h
                              </span>
                              <span className="text-[#EA1D2C]">{s.idle_percent}% ocioso</span>
                            </div>
                            <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden mt-2">
                              <div
                                className="h-full bg-[#EA1D2C] rounded-full"
                                style={{ width: `${Math.min(100, s.idle_percent)}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interactive Discount Slider + Margin Composition Bar */}
                  <div className="p-4 rounded-2xl bg-[#F7F7F8] border border-zinc-200/80 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-bold text-zinc-700">
                        2. Desconto Desejado para Testar o Guardrail:
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[15, 25, 40].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDesiredDiscount(preset)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                              desiredDiscount === preset
                                ? "bg-zinc-900 text-white"
                                : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                            }`}
                          >
                            {preset}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min={5}
                        max={60}
                        value={desiredDiscount}
                        onChange={(e) => setDesiredDiscount(Number(e.target.value))}
                        className="w-full accent-[#EA1D2C] cursor-pointer"
                      />
                      <span className="text-xl font-extrabold text-zinc-900 w-16 text-right">
                        {desiredDiscount}%
                      </span>
                    </div>

                    {/* Unit Economics Visual Bar */}
                    {currentRest && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] font-semibold text-zinc-500">
                          <span>Composição do Preço (100%)</span>
                          <span>
                            {willTriggerGuardrail ? (
                              <span className="text-amber-700 font-bold">
                                Excede teto seguro ({effectiveCap}%) — Guardrail vai cortar!
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-bold">Dentro da margem segura</span>
                            )}
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full overflow-hidden flex bg-zinc-200">
                          <div
                            style={{ width: `${currentRest.cmv_percent}%` }}
                            className="bg-zinc-700"
                            title={`CMV: ${currentRest.cmv_percent}%`}
                          />
                          <div
                            style={{ width: `${Math.min(100 - currentRest.cmv_percent, desiredDiscount)}%` }}
                            className={willTriggerGuardrail ? "bg-amber-500" : "bg-[#EA1D2C]"}
                            title={`Desconto: ${desiredDiscount}%`}
                          />
                          <div
                            style={{
                              width: `${Math.max(0, 100 - currentRest.cmv_percent - desiredDiscount)}%`,
                            }}
                            className="bg-emerald-500"
                            title="Margem líquida"
                          />
                        </div>
                        <div className="flex flex-wrap gap-4 text-[11px] text-zinc-600 pt-0.5">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-zinc-700" /> CMV ({currentRest.cmv_percent}%)
                          </span>
                          <span className="flex items-center gap-1">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                willTriggerGuardrail ? "bg-amber-500" : "bg-[#EA1D2C]"
                              }`}
                            />{" "}
                            Desconto ({desiredDiscount}%)
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Margem (
                            {Math.max(0, 100 - currentRest.cmv_percent - desiredDiscount)}%)
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleGenerateCampaign}
                    disabled={generatingCamp || !currentRest}
                    className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-sm transition cursor-pointer"
                  >
                    {generatingCamp
                      ? "Gemini criando copy e Guardrail validando margem..."
                      : "Gerar Oferta com IA e Publicar no App"}
                  </button>

                  {/* Guardrail Audit Result */}
                  {lastCampOutput && (
                    <div className="p-5 rounded-2xl border-2 border-amber-300 bg-amber-50/70 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                          Auditoria do Guardrail Concluída
                        </span>
                        <span className="text-[11px] font-bold bg-white px-2.5 py-0.5 rounded-full border border-amber-200 text-zinc-700">
                          Fonte: {lastCampOutput.ai_source}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white p-3 rounded-xl border border-amber-200">
                          <span className="text-[11px] text-zinc-500 block">Desconto Solicitado</span>
                          <strong className="text-lg font-extrabold text-zinc-400 line-through">
                            {lastCampOutput.guardrail.requested}%
                          </strong>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-emerald-300">
                          <span className="text-[11px] text-emerald-700 font-semibold block">
                            Aprovado pelo Código
                          </span>
                          <strong className="text-lg font-extrabold text-emerald-600">
                            {lastCampOutput.guardrail.approved}% OFF
                          </strong>
                        </div>
                      </div>

                      {lastCampOutput.guardrail.applied && (
                        <p className="text-xs font-bold text-amber-900 bg-amber-100/80 px-3 py-2 rounded-xl">
                          Trava ativada: {lastCampOutput.guardrail.reasons.join(" • ")}
                        </p>
                      )}

                      <div className="bg-white p-3.5 rounded-xl border border-zinc-200">
                        <p className="font-bold text-sm text-zinc-900">{lastCampOutput.campaign.title}</p>
                        <p className="text-xs text-zinc-600 mt-1">{lastCampOutput.campaign.description}</p>
                      </div>
                    </div>
                  )}

                  {/* Active Campaigns */}
                  <div className="pt-2 space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                      Campanhas Ativas na Loja ({restCampaigns.length})
                    </h4>
                    {restCampaigns.length === 0 ? (
                      <p className="text-xs text-zinc-400">Nenhuma campanha ativa no momento.</p>
                    ) : (
                      restCampaigns.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between p-4 rounded-2xl bg-[#F7F7F8] border border-zinc-200/80 gap-4"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-sm text-zinc-900">{c.title}</p>
                              {c.guardrail_applied && (
                                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                                  Cortado de {c.ai_discount_percent}%
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-600">{c.description}</p>
                          </div>
                          <span className="bg-[#EA1D2C] text-white font-extrabold text-xs px-3 py-1.5 rounded-xl whitespace-nowrap">
                            {c.discount_percent}% OFF
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              {/* Right 4 cols: Live Salon Telemetry */}
              <div className="lg:col-span-4 space-y-6">
                <section className="bg-white p-5 rounded-3xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-zinc-900">Check-ins em Tempo Real</h3>
                    <span className="text-[11px] font-bold text-[#EA1D2C]">{checkins.length} registros</span>
                  </div>

                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {checkins.length === 0 && (
                      <p className="text-xs text-zinc-400 py-4 text-center">
                        Nenhum check-in ainda. Teste na aba &ldquo;App do Cliente&rdquo;!
                      </p>
                    )}
                    {checkins.slice(0, 10).map((ck) => {
                      const r = restaurants.find((item) => item.id === ck.restaurant_id);
                      const p = personas.find((item) => item.id === ck.persona_id);
                      return (
                        <div
                          key={ck.id}
                          className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200/70 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span className="text-zinc-900">{r?.name || "Restaurante"}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                ck.is_incremental
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {ck.is_incremental ? "Incremental" : "Recorrente"}
                            </span>
                          </div>
                          <p className="text-zinc-600">
                            {p?.name || "Cliente"} • {ck.party_size}p •{" "}
                            <span className="uppercase font-bold text-zinc-800">{ck.mode}</span>
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-0.5">
                            <span>{ck.phone_masked ? `LGPD: ${ck.phone_masked}` : "Sem opt-in celular"}</span>
                            {ck.giftback_cents > 0 && (
                              <span className="font-extrabold text-[#EA1D2C]">
                                +R$ {(ck.giftback_cents / 100).toFixed(2)} Giftback
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="bg-white p-5 rounded-3xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-3">
                  <h3 className="text-sm font-extrabold text-zinc-900">Gatilhos de CRM Pós-Visita</h3>
                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {feedbacks.length === 0 && (
                      <p className="text-xs text-zinc-400 py-4 text-center">Nenhuma avaliação enviada ainda.</p>
                    )}
                    {feedbacks.slice(0, 10).map((fb) => (
                      <div
                        key={fb.id}
                        className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200/70 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-amber-500">{"★".repeat(fb.rating)}</span>
                          <span className="capitalize text-zinc-500 text-[11px]">{fb.sentiment}</span>
                        </div>
                        {fb.comment && <p className="text-zinc-700 italic">&ldquo;{fb.comment}&rdquo;</p>}
                        <p className="text-[#EA1D2C] font-bold bg-[#FFF0F1] px-2.5 py-1.5 rounded-xl text-[11px]">
                          {fb.action}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </>
        ) : (
          /* CONSUMER APP VIEW — IFOOD EXPERIENCE */
          <>
            {/* Red iFood Hero Banner with Client GIF */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#EA1D2C] via-[#D91624] to-[#A60F1B] text-white p-6 sm:p-8 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 bg-black/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold">
                    <span>iFood Comer Fora • Experiências no Shopping</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Onde vamos comer no shopping hoje?
                  </h1>
                  <p className="text-sm text-red-100 leading-relaxed">
                    Conte seu roteiro em texto livre. Nossa IA combina seu momento com mesas disponíveis agora e calcula seu benefício exclusivo de salão.
                  </p>
                </div>

                <div className="self-start sm:self-center">
                  <StickerBadge
                    src="/sticker-cliente.gif"
                    alt="GIF Cliente iFood"
                    fallbackLabel="Comer Fora"
                  />
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 7 cols: Concierge Search + Restaurant Cards */}
              <div className="lg:col-span-7 space-y-6">
                <section className="bg-white p-6 rounded-3xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Quem está pedindo (Persona)
                      </label>
                      <select
                        value={selectedPersonaId}
                        onChange={(e) => setSelectedPersonaId(e.target.value)}
                        className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-sm font-semibold bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                      >
                        {personas.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.profile})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Localização no Shopping
                      </label>
                      <select
                        value={selectedMallId}
                        onChange={(e) => setSelectedMallId(e.target.value)}
                        className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-sm font-semibold bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                      >
                        {malls.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} — {m.neighborhood}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Seu plano no shopping
                    </label>
                    <textarea
                      rows={2}
                      value={planText}
                      onChange={(e) => setPlanText(e.target.value)}
                      placeholder="Ex: Vou ao cinema às 16h e quero almoçar algo rápido antes..."
                      className="w-full border border-zinc-200 rounded-2xl px-4 py-3 text-sm bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                    />
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      {[
                        "Cinema às 16h + almoço rápido",
                        "Almoço executivo entre reuniões",
                        "Jantar especial a dois após compras",
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setPlanText(chip)}
                          className="text-xs font-semibold bg-[#F7F7F8] hover:bg-[#FFF0F1] hover:text-[#EA1D2C] border border-zinc-200 px-3 py-1.5 rounded-full transition"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleRecommend}
                    disabled={recommending}
                    className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-sm transition cursor-pointer"
                  >
                    {recommending ? "Concierge IA analisando mesas e benefícios..." : "Encontrar Restaurantes Agora"}
                  </button>
                </section>

                {/* Results List */}
                {recommendations.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-600">
                        Sugestões para Você ({recommendations.length})
                      </h2>
                      {recSource && (
                        <span className="text-[11px] font-semibold text-zinc-400">Ranking: {recSource}</span>
                      )}
                    </div>

                    {recommendations.map((rec, index) => (
                      <div
                        key={rec.restaurant.id}
                        className={`bg-white p-5 rounded-3xl border transition-all ${
                          activeRec?.restaurant.id === rec.restaurant.id
                            ? "border-[#EA1D2C] ring-2 ring-[#EA1D2C]/15 shadow-md"
                            : "border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)]"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {index === 0 && (
                                <span className="text-[10px] font-extrabold uppercase bg-[#EA1D2C] text-white px-2.5 py-0.5 rounded-full">
                                  Melhor Escolha
                                </span>
                              )}
                              <h3 className="text-lg font-extrabold text-zinc-900">{rec.restaurant.name}</h3>
                              <span className="text-xs font-semibold text-zinc-500">• {rec.restaurant.cuisine}</span>
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                                {rec.match_score}% Match
                              </span>
                            </div>

                            <p className="text-xs text-zinc-600 leading-relaxed">{rec.reason}</p>

                            <div className="inline-block bg-[#F7F7F8] border border-zinc-200/70 rounded-xl px-3 py-1.5 text-xs">
                              <span className="text-zinc-500">Sugestão do chef:</span>{" "}
                              <strong className="text-zinc-900">{rec.suggested_dish}</strong>{" "}
                              <span className="text-zinc-400">
                                (Ticket R$ {Number(rec.restaurant.avg_ticket).toFixed(2)})
                              </span>
                            </div>

                            <div className="pt-1 flex flex-wrap items-center gap-2">
                              {rec.customer_discount > 0 ? (
                                <span className="text-xs font-extrabold bg-[#00A268] text-white px-3 py-1 rounded-full">
                                  {rec.customer_discount}% OFF no Salão
                                </span>
                              ) : (
                                <span className="text-xs font-semibold bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full">
                                  Sem oferta ativa no horário
                                </span>
                              )}

                              {rec.is_incremental ? (
                                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                  Cliente novo no salão (0 pedidos delivery/30d)
                                </span>
                              ) : (
                                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                                  Anticanibalização: {rec.orders_30d} pedido(s) delivery/30d
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              setActiveRec(rec);
                              setLastCheckin(null);
                              setLastFeedback(null);
                            }}
                            className="bg-[#EA1D2C] hover:bg-[#C81422] text-white text-xs font-extrabold px-5 py-3.5 rounded-2xl whitespace-nowrap shadow-sm transition cursor-pointer self-start"
                          >
                            Ir para o Salão
                          </button>
                        </div>
                      </div>
                    ))}
                  </section>
                )}
              </div>

              {/* Right 5 cols: Salon Experience Simulator (Totem / QR + Giftback) */}
              <div className="lg:col-span-5">
                {activeRec ? (
                  <section className="bg-white p-6 rounded-3xl border-2 border-[#EA1D2C] shadow-lg space-y-5 sticky top-24">
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                          Experiência Presencial •{" "}
                          {activeRec.restaurant.checkin_mode === "totem" ? "Totem / Balcão" : "QR Code na Mesa"}
                        </span>
                        <h3 className="text-lg font-extrabold text-zinc-900 mt-0.5">
                          {activeRec.restaurant.name}
                        </h3>
                      </div>
                      <span className="text-sm font-extrabold bg-[#FFF0F1] text-[#EA1D2C] px-3 py-1 rounded-full">
                        {activeRec.customer_discount}% OFF
                      </span>
                    </div>

                    {!lastCheckin ? (
                      <div className="space-y-4">
                        {/* Visual Mode Preview Box */}
                        <div className="p-4 rounded-2xl bg-[#18181B] text-white flex items-center justify-between gap-4">
                          <div>
                            <p className="text-xs font-bold text-zinc-400">
                              {activeRec.restaurant.checkin_mode === "totem"
                                ? "Check-in Expresso no Totem"
                                : "Leitura de QR Code na Mesa"}
                            </p>
                            <p className="text-sm font-extrabold mt-0.5">
                              {activeRec.restaurant.checkin_mode === "totem"
                                ? "Retire sua senha digital sem fila"
                                : "Desconto vinculado à comanda da mesa"}
                            </p>
                          </div>
                          <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center font-mono text-xs font-extrabold">
                            {activeRec.restaurant.checkin_mode === "totem" ? "TOTEM" : "QR"}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-zinc-600 mb-1.5">
                            Quantidade de pessoas
                          </label>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setPartySize(Math.max(1, partySize - 1))}
                              className="w-10 h-10 rounded-xl border border-zinc-200 font-bold text-lg hover:bg-zinc-50"
                            >
                              -
                            </button>
                            <span className="font-extrabold text-base w-8 text-center">{partySize}</span>
                            <button
                              type="button"
                              onClick={() => setPartySize(Math.min(12, partySize + 1))}
                              className="w-10 h-10 rounded-xl border border-zinc-200 font-bold text-lg hover:bg-zinc-50"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200/80 space-y-2.5">
                          <label className="flex items-start gap-2.5 text-xs text-zinc-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={phoneOptin}
                              onChange={(e) => setPhoneOptin(e.target.checked)}
                              className="mt-0.5 accent-[#EA1D2C]"
                            />
                            <span>
                              <strong>Opt-in LGPD:</strong> Vincular celular mascarado para receber Giftback em R$ após a refeição
                            </span>
                          </label>

                          {phoneOptin && (
                            <input
                              type="text"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="(11) 98765-4321"
                              className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm bg-white"
                            />
                          )}
                        </div>

                        <button
                          onClick={handleCheckin}
                          disabled={checkingIn}
                          className="w-full bg-[#EA1D2C] hover:bg-[#C81422] text-white font-extrabold py-3.5 rounded-2xl text-sm shadow-sm transition cursor-pointer"
                        >
                          {checkingIn
                            ? "Validando check-in no salão..."
                            : `Confirmar Check-in (${activeRec.customer_discount}% OFF)`}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Digital Pass Receipt */}
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold uppercase text-emerald-800">
                              Check-in Validado
                            </span>
                            <span className="font-mono text-xs font-extrabold bg-white px-2.5 py-0.5 rounded-lg border border-emerald-200 text-emerald-900">
                              {lastCheckin.code}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-emerald-950">
                            Benefício ativo: {lastCheckin.applied_discount}% OFF para {lastCheckin.checkin.party_size} pessoa(s)
                          </p>
                          {lastCheckin.checkin.phone_masked && (
                            <p className="text-xs text-emerald-700">
                              Celular protegido (LGPD): {lastCheckin.checkin.phone_masked}
                            </p>
                          )}
                        </div>

                        {/* Post-Visit Rating & Giftback */}
                        <div className="border-t border-zinc-100 pt-4 space-y-3">
                          <div>
                            <h4 className="text-sm font-extrabold text-zinc-900">
                              Como foi sua experiência no salão?
                            </h4>
                            <p className="text-xs text-zinc-500">
                              Sua avaliação libera Giftback automático calculado dentro da margem da loja.
                            </p>
                          </div>

                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition ${
                                  rating === star
                                    ? "bg-amber-400 border-amber-500 text-zinc-950 shadow-sm"
                                    : "bg-[#F7F7F8] border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                                }`}
                              >
                                {star} ★
                              </button>
                            ))}
                          </div>

                          <textarea
                            rows={2}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Conte como foi o atendimento ou o prato..."
                            className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-xs bg-[#F7F7F8] focus:bg-white outline-none"
                          />

                          <button
                            onClick={handleFeedback}
                            disabled={sendingFeedback}
                            className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold py-3 rounded-2xl text-xs transition cursor-pointer"
                          >
                            {sendingFeedback ? "Calculando Giftback..." : "Enviar Avaliação e Desbloquear Giftback"}
                          </button>
                        </div>

                        {lastFeedback && (
                          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#EA1D2C] to-[#B9121F] text-white space-y-1.5 shadow-md">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-100">
                                Carteira Giftback iFood
                              </span>
                              <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full capitalize">
                                {lastFeedback.feedback.sentiment}
                              </span>
                            </div>
                            <p className="text-2xl font-extrabold">
                              + R$ {(lastFeedback.giftback_cents / 100).toFixed(2)} creditados
                            </p>
                            <p className="text-xs text-red-100">
                              Ação automática de CRM: {lastFeedback.feedback.action}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                ) : (
                  <section className="bg-white p-6 rounded-3xl border border-[#EBEBED] shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                      Passo a Passo da Experiência
                    </span>
                    <h3 className="text-base font-extrabold text-zinc-900">
                      Teste o ciclo completo B2C
                    </h3>
                    <ol className="text-xs text-zinc-600 space-y-2.5 list-decimal list-inside leading-relaxed">
                      <li>
                        Alterne entre personas no topo para comparar quem tem <strong>0 pedidos no delivery</strong> com quem já pede sempre.
                      </li>
                      <li>
                        Clique em <strong>Encontrar Restaurantes Agora</strong> para ver o ranking da IA e a trava anticanibalização.
                      </li>
                      <li>
                        Clique em <strong>Ir para o Salão</strong> para simular o check-in no Totem ou QR Code e resgatar seu Giftback.
                      </li>
                    </ol>
                  </section>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
