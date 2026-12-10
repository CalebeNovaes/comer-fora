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
  id: string;
  restaurant_id: string;
  weekday: string;
  start_hour: number;
  end_hour: number;
  idle_percent: number;
};
type Campaign = {
  id: string;
  restaurant_id: string;
  title: string;
  description: string;
  slot_id: string | null;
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
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [desiredDiscount, setDesiredDiscount] = useState(35);
  const [generatingCamp, setGeneratingCamp] = useState(false);
  const [lastCampResult, setLastCampResult] = useState<Campaign | null>(null);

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
  } | null>(null);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("Atendimento rápido no salão e prato muito bem servido!");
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
    setLastCampResult(null);
    try {
      const sugRes = await fetch("/api/partner/suggest-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurant_id: currentRest.id }),
      });
      const sug = await sugRes.json();
      if (!sugRes.ok) throw new Error(sug.error || "Erro ao sugerir campanha");

      const pubRes = await fetch("/api/partner/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          title: sug.draft.title,
          description: sug.draft.description,
          slot_id: sug.draft.slot_id,
          requested_discount: Number(desiredDiscount),
          source: sug.ai_source,
        }),
      });
      const pub = await pubRes.json();
      if (!pubRes.ok) throw new Error(pub.error || "Erro ao publicar campanha");
      setLastCampResult(pub.campaign);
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
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center text-zinc-600 font-medium">
        Carregando iFood Comer Fora...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      {/* Header */}
      <header className="bg-red-600 text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-white text-red-600 font-extrabold px-2 py-0.5 rounded text-sm tracking-tight">
                iFood
              </span>
              <h1 className="text-xl font-bold tracking-tight">Comer Fora — Salão & Shoppings</h1>
            </div>
            <p className="text-red-100 text-xs mt-1">
              IA com guardrails financeiros, anticanibalização de delivery e fidelização pós-consumo
            </p>
          </div>

          <div className="flex bg-red-700/70 p-1 rounded-lg self-start sm:self-auto">
            <button
              onClick={() => setTab("partner")}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition ${
                tab === "partner" ? "bg-white text-red-600 shadow" : "text-red-100 hover:text-white"
              }`}
            >
              Para Parceiro
            </button>
            <button
              onClick={() => setTab("user")}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition ${
                tab === "user" ? "bg-white text-red-600 shadow" : "text-red-100 hover:text-white"
              }`}
            >
              Para Usuário
            </button>
          </div>
        </div>
      </header>

      {/* KPI Strip */}
      <div className="bg-white border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 py-3 grid grid-cols-3 gap-4 text-center sm:text-left">
          <div>
            <p className="text-xs text-zinc-500 uppercase font-semibold">Check-ins no Salão</p>
            <p className="text-lg font-bold text-zinc-900">{totalCheckins}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 uppercase font-semibold">Demanda Incremental</p>
            <p className="text-lg font-bold text-emerald-600">
              {incrementalPct}% <span className="text-xs font-normal text-zinc-500">({incrementalCount} novos)</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 uppercase font-semibold">Giftback Gerado</p>
            <p className="text-lg font-bold text-red-600">R$ {totalGiftback.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="max-w-6xl mx-auto px-4 mt-4">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 py-6">
        {tab === "partner" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Coluna 1 & 2: Configuração + Gerador de Campanha */}
            <div className="lg:col-span-2 space-y-6">
              <section className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold">1. Loja e Operação no Salão</h2>
                    <p className="text-xs text-zinc-500">Configure como o cliente valida o benefício presencialmente</p>
                  </div>
                  <select
                    value={currentRest?.id || ""}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedRestId(id);
                      const first = slots.find((s) => s.restaurant_id === id);
                      if (first) setSelectedSlotId(first.id);
                      setLastCampResult(null);
                    }}
                    className="border border-zinc-300 rounded-lg px-3 py-2 text-sm font-medium bg-white"
                  >
                    {restaurants.map((r) => {
                      const mall = malls.find((m) => m.id === r.mall_id);
                      return (
                        <option key={r.id} value={r.id}>
                          {r.name} ({mall?.name || "Shopping"})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {currentRest && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-zinc-50 p-3 rounded-lg border border-zinc-100 text-xs">
                      <div>
                        <span className="text-zinc-500 block">Ticket Médio</span>
                        <strong className="text-sm">R$ {Number(currentRest.avg_ticket).toFixed(2)}</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">CMV</span>
                        <strong className="text-sm">{currentRest.cmv_percent}%</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Margem Mínima</span>
                        <strong className="text-sm">{currentRest.min_margin_percent}%</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Teto Salão</span>
                        <strong className="text-sm text-red-600">{currentRest.salon_discount_cap}%</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Comer Fora:</span>
                        <button
                          onClick={() => handleConfigUpdate({ comer_fora_active: !currentRest.comer_fora_active })}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                            currentRest.comer_fora_active
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {currentRest.comer_fora_active ? "Ativo no App" : "Pausado"}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Modo Salão:</span>
                        <div className="inline-flex rounded-lg border border-zinc-300 overflow-hidden text-xs font-semibold">
                          <button
                            onClick={() => handleConfigUpdate({ checkin_mode: "totem" })}
                            className={`px-3 py-1.5 ${
                              currentRest.checkin_mode === "totem"
                                ? "bg-zinc-900 text-white"
                                : "bg-white text-zinc-700 hover:bg-zinc-100"
                            }`}
                          >
                            Totem / Balcão
                          </button>
                          <button
                            onClick={() => handleConfigUpdate({ checkin_mode: "qrcode" })}
                            className={`px-3 py-1.5 ${
                              currentRest.checkin_mode === "qrcode"
                                ? "bg-zinc-900 text-white"
                                : "bg-white text-zinc-700 hover:bg-zinc-100"
                            }`}
                          >
                            QR Code na Mesa
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </section>

              <section className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-4">
                <div>
                  <h2 className="text-base font-bold">2. Gerador de Campanha para Horário Ocioso (IA + Guardrail)</h2>
                  <p className="text-xs text-zinc-500">
                    Teste pedir um desconto agressivo (ex: 35%) para ver o motor financeiro travar na margem segura
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-600 mb-1">Janela Ociosa Detectada</label>
                    <select
                      value={selectedSlotId}
                      onChange={(e) => setSelectedSlotId(e.target.value)}
                      className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm bg-white"
                    >
                      {restSlots.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.weekday} • {s.start_hour}h às {s.end_hour}h ({s.idle_percent}% ocioso)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 mb-1">Desconto Desejado (%)</label>
                    <input
                      type="number"
                      min={5}
                      max={60}
                      value={desiredDiscount}
                      onChange={(e) => setDesiredDiscount(Number(e.target.value))}
                      className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                </div>

                <button
                  onClick={handleGenerateCampaign}
                  disabled={generatingCamp || !currentRest}
                  className="w-full sm:w-auto bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition"
                >
                  {generatingCamp ? "Calculando margem e gerando oferta..." : "Gerar Campanha com IA"}
                </button>

                {lastCampResult && (
                  <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/70 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm text-zinc-900">{lastCampResult.title}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                          Aprovado: {lastCampResult.discount_percent}% OFF
                        </span>
                        {lastCampResult.guardrail_applied && (
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-600 text-white">
                            Guardrail ativado (IA pediu {lastCampResult.ai_discount_percent}%)
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-zinc-700">{lastCampResult.description}</p>
                  </div>
                )}

                <div className="pt-2 border-t border-zinc-100">
                  <h3 className="text-xs font-bold uppercase text-zinc-500 mb-2">
                    Campanhas Ativas nesta Loja ({restCampaigns.length})
                  </h3>
                  <div className="space-y-2">
                    {restCampaigns.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-sm"
                      >
                        <div>
                          <p className="font-semibold">{c.title}</p>
                          <p className="text-xs text-zinc-500">{c.description}</p>
                        </div>
                        <span className="font-extrabold text-red-600 whitespace-nowrap ml-3">
                          {c.discount_percent}% OFF
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* Coluna 3: Telemetria ao vivo do Salão */}
            <div className="space-y-6">
              <section className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-3">
                <h2 className="text-base font-bold">Últimos Check-ins no Salão</h2>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {checkins.length === 0 && <p className="text-xs text-zinc-500">Nenhum check-in registrado ainda.</p>}
                  {checkins.slice(0, 8).map((ck) => {
                    const r = restaurants.find((item) => item.id === ck.restaurant_id);
                    const p = personas.find((item) => item.id === ck.persona_id);
                    return (
                      <div key={ck.id} className="p-2.5 rounded-lg border border-zinc-100 bg-zinc-50 text-xs space-y-1">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{r?.name || "Restaurante"}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] ${
                              ck.is_incremental
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {ck.is_incremental ? "Incremental" : "Recorrente Delivery"}
                          </span>
                        </div>
                        <p className="text-zinc-600">
                          {p?.name || "Cliente"} • {ck.party_size}p • via{" "}
                          <strong className="uppercase">{ck.mode}</strong>
                        </p>
                        <div className="flex items-center justify-between text-zinc-500">
                          <span>{ck.phone_masked ? `LGPD: ${ck.phone_masked}` : "Sem celular"}</span>
                          {ck.giftback_cents > 0 && (
                            <span className="font-bold text-red-600">
                              Giftback R$ {(ck.giftback_cents / 100).toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-3">
                <h2 className="text-base font-bold">Avaliações & Ações de CRM</h2>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {feedbacks.length === 0 && <p className="text-xs text-zinc-500">Nenhuma avaliação registrada.</p>}
                  {feedbacks.slice(0, 8).map((fb) => (
                    <div key={fb.id} className="p-2.5 rounded-lg border border-zinc-100 bg-zinc-50 text-xs space-y-1">
                      <div className="flex items-center justify-between font-semibold">
                        <span>Nota {fb.rating}/5 ★</span>
                        <span className="capitalize text-zinc-600">{fb.sentiment}</span>
                      </div>
                      {fb.comment && <p className="text-zinc-600 italic">"{fb.comment}"</p>}
                      <p className="text-red-700 font-medium bg-red-50 px-2 py-1 rounded">→ {fb.action}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : (
          /* ABA USUÁRIO */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <section className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm space-y-4">
                <div>
                  <h2 className="text-base font-bold">Planeje sua refeição no Shopping</h2>
                  <p className="text-xs text-zinc-500">
                    Descreva seu passeio. A IA escolhe os restaurantes e aplica a regra anticanibalização automaticamente.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 mb-1">Persona (Histórico Delivery)</label>
                    <select
                      value={selectedPersonaId}
                      onChange={(e) => setSelectedPersonaId(e.target.value)}
                      className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm bg-white"
                    >
                      {personas.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.profile}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 mb-1">Shopping</label>
                    <select
                      value={selectedMallId}
                      onChange={(e) => setSelectedMallId(e.target.value)}
                      className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm bg-white"
                    >
                      {malls.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.neighborhood})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">O que você vai fazer hoje?</label>
                  <textarea
                    rows={2}
                    value={planText}
                    onChange={(e) => setPlanText(e.target.value)}
                    placeholder="Ex: Vou resolver coisas no shopping à tarde e quero um café ou almoço leve..."
                    className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {[
                      "Almoço executivo rápido entre reuniões",
                      "Jantar especial a dois depois das compras",
                      "Lanche da tarde econômico antes do cinema",
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPlanText(preset)}
                        className="text-xs bg-zinc-100 hover:bg-zinc-200 text-zinc-700 px-2.5 py-1 rounded-full"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleRecommend}
                  disabled={recommending}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition"
                >
                  {recommending ? "Analisando perfil e campanhas..." : "Encontrar Restaurantes no Shopping"}
                </button>
              </section>

              {recommendations.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase text-zinc-600">
                      Recomendações Personalizadas ({recommendations.length})
                    </h3>
                    {recSource && (
                      <span className="text-xs text-zinc-400">Origem: {recSource}</span>
                    )}
                  </div>

                  {recommendations.map((rec) => (
                    <div
                      key={rec.restaurant.id}
                      className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-base">{rec.restaurant.name}</h4>
                          <span className="text-xs bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded">
                            {rec.restaurant.cuisine}
                          </span>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            Match {rec.match_score}%
                          </span>
                        </div>

                        <p className="text-xs text-zinc-600">{rec.reason}</p>
                        <p className="text-xs text-zinc-800">
                          <strong>Prato sugerido:</strong> {rec.suggested_dish} •{" "}
                          <span className="text-zinc-500">Ticket médio R$ {Number(rec.restaurant.avg_ticket).toFixed(2)}</span>
                        </p>

                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          {rec.customer_discount > 0 ? (
                            <span className="text-xs font-extrabold bg-red-600 text-white px-2.5 py-1 rounded">
                              {rec.customer_discount}% OFF no Salão
                            </span>
                          ) : (
                            <span className="text-xs font-semibold bg-zinc-200 text-zinc-700 px-2.5 py-1 rounded">
                              Sem campanha ativa
                            </span>
                          )}

                          {rec.is_incremental ? (
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                              0 pedidos no delivery (30d) • Benefício integral
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                              {rec.orders_30d} pedido(s) no delivery (30d) • Anticanibalização aplicada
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
                        className="bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold px-4 py-3 rounded-lg whitespace-nowrap"
                      >
                        Fazer Check-in ({rec.restaurant.checkin_mode === "totem" ? "Totem" : "QR Code"})
                      </button>
                    </div>
                  ))}
                </section>
              )}
            </div>

            {/* Coluna 3: Check-in no Salão + Avaliação Pós-Consumo */}
            <div className="space-y-6">
              {activeRec ? (
                <section className="bg-white p-5 rounded-xl border-2 border-red-500 shadow-sm space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-red-600">
                      Modo {activeRec.restaurant.checkin_mode === "totem" ? "Totem / Balcão" : "QR Code na Mesa"}
                    </span>
                    <h2 className="text-base font-bold mt-0.5">Check-in: {activeRec.restaurant.name}</h2>
                  </div>

                  {!lastCheckin ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-600 mb-1">Pessoas na mesa</label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={partySize}
                          onChange={(e) => setPartySize(Number(e.target.value))}
                          className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm"
                        />
                      </div>

                      <label className="flex items-start gap-2 text-xs text-zinc-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={phoneOptin}
                          onChange={(e) => setPhoneOptin(e.target.checked)}
                          className="mt-0.5"
                        />
                        <span>Aceito vincular meu celular (mascarado LGPD) para receber Giftback pós-refeição</span>
                      </label>

                      {phoneOptin && (
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="(11) 98765-4321"
                          className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm"
                        />
                      )}

                      <button
                        onClick={handleCheckin}
                        disabled={checkingIn}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg text-sm"
                      >
                        {checkingIn ? "Validando check-in..." : `Confirmar Check-in (${activeRec.customer_discount}% OFF)`}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                        <p className="font-bold text-emerald-900">Check-in confirmado no salão!</p>
                        <p className="text-emerald-800">
                          Desconto validado: <strong>{lastCheckin.applied_discount}% OFF</strong>
                        </p>
                        {lastCheckin.checkin.phone_masked && (
                          <p className="text-emerald-700">Contato vinculado: {lastCheckin.checkin.phone_masked}</p>
                        )}
                      </div>

                      <div className="border-t border-zinc-200 pt-3 space-y-3">
                        <h3 className="text-sm font-bold">Avaliação Pós-Consumo (Gera Giftback)</h3>

                        <div>
                          <label className="block text-xs font-semibold text-zinc-600 mb-1">Nota da experiência</label>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                                  rating === star
                                    ? "bg-amber-400 border-amber-500 text-zinc-900"
                                    : "bg-white border-zinc-300 text-zinc-600"
                                }`}
                              >
                                {star} ★
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-zinc-600 mb-1">Comentário</label>
                          <textarea
                            rows={2}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-xs"
                          />
                        </div>

                        <button
                          onClick={handleFeedback}
                          disabled={sendingFeedback}
                          className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-2.5 rounded-lg text-xs"
                        >
                          {sendingFeedback ? "Processando avaliação..." : "Enviar Avaliação e Resgatar Giftback"}
                        </button>
                      </div>

                      {lastFeedback && (
                        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs space-y-1">
                          <p className="font-bold text-red-900">
                            Giftback creditado: R$ {(lastFeedback.giftback_cents / 100).toFixed(2)}
                          </p>
                          <p className="text-red-800">
                            Sentimento: <strong className="capitalize">{lastFeedback.feedback.sentiment}</strong>
                          </p>
                          <p className="text-red-700">Ação IA: {lastFeedback.feedback.action}</p>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              ) : (
                <section className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm text-xs text-zinc-500 space-y-2">
                  <h2 className="text-sm font-bold text-zinc-800">Como testar o fluxo do cliente</h2>
                  <p>1. Escolha uma persona (teste trocar entre cliente novo e cliente que já pediu delivery).</p>
                  <p>2. Clique em <strong>Encontrar Restaurantes no Shopping</strong>.</p>
                  <p>3. Clique em <strong>Fazer Check-in</strong> em qualquer restaurante para simular o Totem ou QR Code e ganhar Giftback.</p>
                </section>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
