"use client";

import { useEffect, useState, useCallback } from "react";
import {
  IFoodTopLogo,
  RestaurantLogo,
  RestaurantStorefrontHeader,
  GoogleMapsWidget,
  RealisticQrCode,
} from "@/components/BrandAssets";
import { SeasonalAtmosphere } from "@/components/SeasonalAtmosphere";
import {
  getRestaurantLocation,
  getSalonQueueStatus,
  calculateDistanceKm,
  formatTravelEstimate,
  REALTIME_HUBS,
} from "@/lib/restaurantMeta";
import {
  SEASONS,
  DEFAULT_CALENDAR_EVENTS,
  WINBACK_COHORTS,
  generatePartnerPlaybook,
  parseCampaignMeta,
  type SeasonId,
  type CalendarEventItem,
} from "@/lib/seasonalEngine";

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
  distanceKm?: number;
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

function LargeStickerCard({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative w-36 h-36 sm:w-44 sm:h-44 lg:w-48 lg:h-48 rounded-3xl bg-[#111114] border-2 border-white/20 shadow-2xl overflow-hidden flex flex-col items-center justify-center shrink-0 group">
      <div className="absolute inset-0 bg-gradient-to-tr from-[#EA1D2C]/20 via-transparent to-white/10 pointer-events-none" />
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-4">
          <span className="w-4 h-4 rounded-full bg-[#EA1D2C] animate-ping mb-2" />
          <span className="text-xs font-extrabold text-white">{caption}</span>
        </div>
      )}
      <span className="absolute bottom-2 inset-x-2 text-center text-[10px] font-extrabold uppercase tracking-wider bg-black/75 backdrop-blur-sm text-white/95 py-1 rounded-full border border-white/10">
        {caption}
      </span>
    </div>
  );
}

export default function ComerForaApp() {
  const [tab, setTab] = useState<"partner" | "user">("partner");
  const [partnerSubTab, setPartnerSubTab] = useState<"idle" | "events" | "winback">("idle");
  const [userSubTab, setUserSubTab] = useState<"realtime" | "concierge" | "calendar" | "winback">(
    "realtime"
  );
  const [activeSeason, setActiveSeason] = useState<SeasonId>("default");
  const [lastAiEngineStatus, setLastAiEngineStatus] = useState<string>("gemini-3.5-flash-lite • Pronto");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [malls, setMalls] = useState<Mall[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [slots, setSlots] = useState<IdleSlot[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);

  // Partner Idle Campaign state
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

  // Partner Seasonal Events & Confraternização state
  const [eventSeasonId, setEventSeasonId] = useState<SeasonId>("dezembro");
  const [eventDateLabel, setEventDateLabel] = useState("20 Dez • Sábado (19h30–23h30)");
  const [eventGroupSize, setEventGroupSize] = useState(16);
  const [eventDiscount, setEventDiscount] = useState(20);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [generatingAiEvent, setGeneratingAiEvent] = useState(false);
  const [publishingEvent, setPublishingEvent] = useState(false);
  const [eventPublishedBanner, setEventPublishedBanner] = useState<string | null>(null);

  // Partner Win-back / Leads state
  const [selectedCohortId, setSelectedCohortId] = useState(WINBACK_COHORTS[0].id);
  const [winbackDiscount, setWinbackDiscount] = useState(25);
  const [winbackCopy, setWinbackCopy] = useState(WINBACK_COHORTS[0].defaultHook);
  const [generatingAiWinback, setGeneratingAiWinback] = useState(false);
  const [publishingWinback, setPublishingWinback] = useState(false);
  const [winbackPublishedBanner, setWinbackPublishedBanner] = useState<string | null>(null);

  // User Real-Time Location & Concierge state
  const [selectedPersonaId, setSelectedPersonaId] = useState("");
  const [selectedMallId, setSelectedMallId] = useState("");
  const [realtimeLocationLabel, setRealtimeLocationLabel] = useState(
    "Festival Gastronômico • Parque Ibirapuera"
  );
  const [realtimeCoords, setRealtimeCoords] = useState<{ lat: number; lng: number }>({
    lat: -23.5874,
    lng: -46.6576,
  });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatusText, setGpsStatusText] = useState(
    "Simulando ponto em SP ou clique para ativar seu GPS real"
  );
  const [realtimeIntent, setRealtimeIntent] = useState(
    "Estou saindo do evento gastronômico e quero descobrir restaurantes próximos sem fila com benefício."
  );
  const [planText, setPlanText] = useState(
    "Quero um almoço executivo rápido entre reuniões com bom custo-benefício."
  );
  const [recommending, setRecommending] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recSource, setRecSource] = useState<string | null>(null);
  const [calendarFilterSeason, setCalendarFilterSeason] = useState<SeasonId | "all">("all");

  // Salon Check-in & Feedback state
  const [activeRec, setActiveRec] = useState<Recommendation | null>(null);
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null);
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
  const [comment, setComment] = useState(
    "Atendimento ágil no salão, prato impecável e desconto aplicado na hora!"
  );
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    feedback: Feedback;
    giftback_cents: number;
  } | null>(null);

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
        const firstSlot = (data.idle_slots || []).find(
          (s: IdleSlot) => s.restaurant_id === firstRest.id
        );
        if (firstSlot) setSelectedSlotId(firstSlot.id);
      }
      if (data.personas?.length && !selectedPersonaId) {
        setSelectedPersonaId(data.personas[0].id);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }, [selectedRestId, selectedPersonaId]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const currentRest = restaurants.find((r) => r.id === selectedRestId) || restaurants[0];

  useEffect(() => {
    if (!currentRest) return;
    const pb = generatePartnerPlaybook({
      restaurantName: currentRest.name,
      cuisine: currentRest.cuisine,
      seasonId: eventSeasonId,
      groupSize: eventGroupSize,
    });
    setEventTitle(pb.title);
    setEventDescription(pb.description);
  }, [currentRest, eventSeasonId, eventGroupSize]);

  const getQueueForRestaurant = useCallback(
    (restId: string) => {
      const hasCamp = campaigns.some(
        (c) => c.restaurant_id === restId && c.status === "active"
      );
      const rSlots = slots.filter((s) => s.restaurant_id === restId);
      const maxIdle = rSlots.reduce(
        (max, s) => Math.max(max, Number(s.idle_percent || 0)),
        0
      );
      const liveCount = checkins.filter((ck) => ck.restaurant_id === restId).length;
      return getSalonQueueStatus({
        restaurantId: restId,
        hasActiveCampaign: hasCamp,
        maxIdlePercent: maxIdle,
        liveCheckinsCount: liveCount,
      });
    },
    [campaigns, slots, checkins]
  );

  const restSlots = slots.filter((s) => s.restaurant_id === currentRest?.id);
  const restCampaigns = campaigns.filter((c) => c.restaurant_id === currentRest?.id);
  const currentRestLocation = currentRest
    ? getRestaurantLocation(currentRest.id, currentRest.name)
    : null;
  const currentRestQueue = currentRest ? getQueueForRestaurant(currentRest.id) : null;

  const marginCeiling = currentRest
    ? Math.max(
        0,
        100 - Number(currentRest.cmv_percent) - Number(currentRest.min_margin_percent)
      )
    : 0;
  const effectiveCap = currentRest
    ? Math.min(marginCeiling, Number(currentRest.salon_discount_cap))
    : 0;
  const willTriggerGuardrail = desiredDiscount > effectiveCap;

  const parsedCampaigns = campaigns.map((c) => ({
    raw: c,
    meta: parseCampaignMeta(c),
    restaurant: restaurants.find((r) => r.id === c.restaurant_id) || null,
  }));

  const partnerPublishedEvents: CalendarEventItem[] = parsedCampaigns
    .filter((item) => item.meta.kind === "event" && item.restaurant)
    .map((item) => ({
      id: item.raw.id,
      dateLabel: "Data Especial • Reserva Aberta",
      seasonId: item.meta.seasonId,
      title: item.meta.cleanTitle,
      restaurantId: item.raw.restaurant_id,
      restaurantName: item.restaurant!.name,
      description: item.raw.description,
      decorHighlight: SEASONS[item.meta.seasonId].defaultDecorTip,
      availableSpots: 16,
      discountPercent: Number(item.raw.discount_percent),
      isPartnerPublished: true,
    }));

  const allCalendarEvents = [...partnerPublishedEvents, ...DEFAULT_CALENDAR_EVENTS];
  const filteredCalendarEvents =
    calendarFilterSeason === "all"
      ? allCalendarEvents
      : allCalendarEvents.filter((ev) => ev.seasonId === calendarFilterSeason);

  const winbackCampaigns = parsedCampaigns.filter(
    (item) => item.meta.kind === "winback" && item.restaurant
  );

  const nearestRestaurants = [...restaurants]
    .map((r) => {
      const loc = getRestaurantLocation(r.id, r.name);
      const distanceKm = calculateDistanceKm(
        realtimeCoords.lat,
        realtimeCoords.lng,
        loc.lat,
        loc.lng
      );
      return { restaurant: r, location: loc, distanceKm };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  async function handleConfigUpdate(updates: {
    comer_fora_active?: boolean;
    checkin_mode?: "totem" | "qrcode";
  }) {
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

      setLastAiEngineStatus(
        sug.ai_source === "ai"
          ? "Gemini AI Ativo (Resposta em tempo real)"
          : `Motor: ${sug.ai_source}`
      );

      const chosenSlotId = restSlots.some((s) => s.id === selectedSlotId)
        ? selectedSlotId
        : sug.draft.slot_id;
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

  async function handleAskGeminiForSeasonalEvent() {
    if (!currentRest) return;
    setGeneratingAiEvent(true);
    setError(null);
    try {
      const res = await fetch("/api/partner/suggest-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          theme_context: `Data comemorativa: ${SEASONS[eventSeasonId].label} (${SEASONS[eventSeasonId].monthLabel}), grupo de ${eventGroupSize} pessoas`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft) {
        setLastAiEngineStatus(
          data.ai_source === "ai"
            ? "Gemini AI Ativo (Resposta em tempo real)"
            : `Motor: ${data.ai_source}`
        );
        const season = SEASONS[eventSeasonId];
        setEventTitle(`${season.label} • ${data.draft.title}`);
        setEventDescription(
          `${data.draft.description} | Ambientação sugerida: ${season.defaultDecorTip}`
        );
      }
    } catch {
      // Keep local playbook if network fails
    } finally {
      setGeneratingAiEvent(false);
    }
  }

  async function handlePublishSeasonalEvent() {
    if (!currentRest || !eventTitle.trim()) return;
    setPublishingEvent(true);
    setError(null);
    setEventPublishedBanner(null);
    try {
      const taggedTitle = `[EVENTO:${eventSeasonId}] ${eventTitle.trim()}`;
      const fullDesc = `${eventDateLabel} • ${eventDescription.trim()}`;
      const res = await fetch("/api/partner/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          title: taggedTitle,
          description: fullDesc,
          slot_id: restSlots[0]?.id ?? null,
          requested_discount: Number(eventDiscount),
          source: "ai-seasonal-planner",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao publicar evento sazonal");

      const approved = data.guardrail?.approved ?? eventDiscount;
      setEventPublishedBanner(
        `Evento publicado no Calendário do Cliente com ${approved}% OFF${
          data.guardrail?.applied ? ` (ajustado pelo guardrail de ${eventDiscount}%)` : ""
        }!`
      );
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao publicar evento");
    } finally {
      setPublishingEvent(false);
    }
  }

  async function handleAskGeminiForWinback() {
    if (!currentRest) return;
    setGeneratingAiWinback(true);
    setError(null);
    try {
      const cohort =
        WINBACK_COHORTS.find((c) => c.id === selectedCohortId) || WINBACK_COHORTS[0];
      const res = await fetch("/api/partner/suggest-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          winback_segment: cohort.name,
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft) {
        setLastAiEngineStatus(
          data.ai_source === "ai"
            ? "Gemini AI Ativo (Resposta em tempo real)"
            : `Motor: ${data.ai_source}`
        );
        setWinbackCopy(
          `Convite especial do ${currentRest.name}: ${data.draft.title} — ${data.draft.description}`
        );
      }
    } catch {
      // Keep default copy on error
    } finally {
      setGeneratingAiWinback(false);
    }
  }

  async function handlePublishWinback() {
    if (!currentRest || !winbackCopy.trim()) return;
    setPublishingWinback(true);
    setError(null);
    setWinbackPublishedBanner(null);
    try {
      const cohort =
        WINBACK_COHORTS.find((c) => c.id === selectedCohortId) || WINBACK_COHORTS[0];
      const taggedTitle = `[WINBACK] Reativação VIP • ${cohort.type}`;
      const fullDesc = `Público: ${cohort.name} (${cohort.audienceSize} contatos via ${cohort.recommendedChannel}) • "${winbackCopy.trim()}"`;

      const res = await fetch("/api/partner/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          title: taggedTitle,
          description: fullDesc,
          slot_id: restSlots[0]?.id ?? null,
          requested_discount: Number(winbackDiscount),
          source: "ai-winback-crm",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao disparar campanha de reativação");

      const approved = data.guardrail?.approved ?? winbackDiscount;
      setWinbackPublishedBanner(
        `Campanha enviada para ${cohort.audienceSize} clientes/leads com ${approved}% OFF${
          data.guardrail?.applied ? ` (guardrail ajustou de ${winbackDiscount}%)` : ""
        } e publicada no App do Cliente!`
      );
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao publicar reativação");
    } finally {
      setPublishingWinback(false);
    }
  }

  function handleRequestBrowserGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatusText("GPS indisponível neste navegador — use um dos locais abaixo.");
      return;
    }
    setGpsLoading(true);
    setGpsStatusText("Solicitando permissão de localização GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setRealtimeCoords({ lat, lng });
        setRealtimeLocationLabel(`Minha Localização GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
        setGpsStatusText("GPS conectado em tempo real!");
        setGpsLoading(false);
      },
      () => {
        setGpsStatusText(
          "Permissão GPS não concedida — mantendo localização selecionada em São Paulo."
        );
        setGpsLoading(false);
      },
      { timeout: 6000 }
    );
  }

  function handleManualLocationChange(val: string) {
    setRealtimeLocationLabel(val);
    const lower = val.toLowerCase();
    if (lower.includes("ibirapuera") || lower.includes("mariana") || lower.includes("moema")) {
      setRealtimeCoords({ lat: -23.5874, lng: -46.6576 });
    } else if (lower.includes("eldorado") || lower.includes("pinheiros") || lower.includes("madalena")) {
      setRealtimeCoords({ lat: -23.5724, lng: -46.6958 });
    } else if (lower.includes("paulista") || lower.includes("jardins") || lower.includes("augusta")) {
      setRealtimeCoords({ lat: -23.5614, lng: -46.6559 });
    } else if (lower.includes("tatuap") || lower.includes("analia") || lower.includes("anália")) {
      setRealtimeCoords({ lat: -23.5615, lng: -46.5608 });
    } else if (lower.includes("liberdade") || lower.includes("centro") || lower.includes("sé")) {
      setRealtimeCoords({ lat: -23.5553, lng: -46.6356 });
    } else if (lower.includes("itaim") || lower.includes("faria lima") || lower.includes("iguatemi")) {
      setRealtimeCoords({ lat: -23.5785, lng: -46.6845 });
    }
  }

  async function handleRealtimeSearch() {
    if (!selectedPersonaId) return;
    setRecommending(true);
    setError(null);
    setActiveRec(null);
    setActiveCardKey(null);
    setLastCheckin(null);
    setLastFeedback(null);

    const topNearestSummary = nearestRestaurants
      .slice(0, 4)
      .map(
        (n) =>
          `${n.restaurant.name} (${n.restaurant.cuisine}, a ${n.distanceKm} km em ${n.location.neighborhood})`
      )
      .join("; ");

    const composedPrompt = `[MODO TEMPO REAL • LOCALIZAÇÃO ATUAL: ${realtimeLocationLabel}] ${realtimeIntent}. Restaurantes mais próximos por GPS agora: ${topNearestSummary}. Monte um roteiro prático priorizando proximidade e menor fila.`;

    try {
      const res = await fetch("/api/user/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona_id: selectedPersonaId,
          plan_text: composedPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao analisar roteiro em tempo real");

      const enriched: Recommendation[] = (data.recommendations || [])
        .map((rec: Recommendation) => {
          const loc = getRestaurantLocation(rec.restaurant.id, rec.restaurant.name);
          const dist = calculateDistanceKm(
            realtimeCoords.lat,
            realtimeCoords.lng,
            loc.lat,
            loc.lng
          );
          return {
            ...rec,
            distanceKm: dist,
            reason: `A ${formatTravelEstimate(dist)} de ${realtimeLocationLabel}. ${rec.reason}`,
          };
        })
        .sort(
          (a: Recommendation, b: Recommendation) =>
            (a.distanceKm ?? 99) - (b.distanceKm ?? 99)
        );

      setRecommendations(enriched);
      setRecSource(data.ai_source || null);
      setLastAiEngineStatus(
        data.ai_source === "ai"
          ? "Gemini AI Ativo (Roteiro em tempo real gerado)"
          : `Motor: ${data.ai_source || "ativo"}`
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao buscar roteiros próximos");
    } finally {
      setRecommending(false);
    }
  }

  async function handleRecommend() {
    if (!selectedPersonaId || !planText.trim()) return;
    setRecommending(true);
    setError(null);
    setActiveRec(null);
    setActiveCardKey(null);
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
      setLastAiEngineStatus(
        data.ai_source === "ai"
          ? "Gemini AI Ativo (Resposta em tempo real)"
          : `Motor: ${data.ai_source || "ativo"}`
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao buscar recomendações");
    } finally {
      setRecommending(false);
    }
  }

  function handleSelectCalendarEventForCheckin(ev: CalendarEventItem) {
    setActiveSeason(ev.seasonId);
    const rest =
      restaurants.find((r) => r.id === ev.restaurantId) ||
      restaurants.find((r) => r.name.toLowerCase() === ev.restaurantName.toLowerCase()) ||
      restaurants[0];
    if (!rest) return;

    setActiveCardKey(`cal-${ev.id}`);
    setActiveRec({
      restaurant: rest,
      campaign: {
        id: ev.id,
        restaurant_id: rest.id,
        title: ev.title,
        description: ev.description,
        slot_id: null,
        discount_percent: ev.discountPercent,
        ai_discount_percent: ev.discountPercent,
        guardrail_applied: false,
        source: "seasonal-calendar",
        status: "active",
        created_at: new Date().toISOString(),
      },
      orders_30d: 0,
      is_incremental: true,
      customer_discount: ev.discountPercent,
      match_score: 98,
      reason: `Reserva especial (${ev.dateLabel}): ${ev.description}`,
      suggested_dish: Array.isArray(rest.menu) && rest.menu[0] ? String(rest.menu[0]) : "Menu Especial",
    });
    setLastCheckin(null);
    setLastFeedback(null);
  }

  function handleSelectWinbackForCheckin(item: {
    raw: Campaign;
    meta: { cleanTitle: string };
    restaurant: Restaurant;
  }) {
    setActiveCardKey(`wb-${item.raw.id}`);
    setActiveRec({
      restaurant: item.restaurant,
      campaign: item.raw,
      orders_30d: 0,
      is_incremental: true,
      customer_discount: Number(item.raw.discount_percent),
      match_score: 96,
      reason: `Benefício exclusivo de reativação: ${item.raw.description}`,
      suggested_dish:
        Array.isArray(item.restaurant.menu) && item.restaurant.menu[0]
          ? String(item.restaurant.menu[0])
          : "Prato Assinatura",
    });
    setLastCheckin(null);
    setLastFeedback(null);
  }

  async function handleCheckin() {
    if (!activeRec || !selectedPersonaId) return;
    setCheckingIn(true);
    setError(null);
    setLastFeedback(null);
    try {
      const validCampaignId =
        activeRec.campaign && campaigns.some((c) => c.id === activeRec.campaign?.id)
          ? activeRec.campaign.id
          : null;

      const res = await fetch("/api/salon/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: activeRec.restaurant.id,
          campaign_id: validCampaignId,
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
        applied_discount: activeRec.customer_discount || data.applied_discount,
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
  const incrementalPct =
    totalCheckins > 0 ? Math.round((incrementalCount / totalCheckins) * 100) : 0;

  const activeRecLocation = activeRec
    ? getRestaurantLocation(activeRec.restaurant.id, activeRec.restaurant.name)
    : null;
  const activeRecQueue = activeRec ? getQueueForRestaurant(activeRec.restaurant.id) : null;

  const currentSeasonTheme = SEASONS[activeSeason];
  const currentPlaybook = currentRest
    ? generatePartnerPlaybook({
        restaurantName: currentRest.name,
        cuisine: currentRest.cuisine,
        seasonId: eventSeasonId,
        groupSize: eventGroupSize,
      })
    : null;
  const currentCohort =
    WINBACK_COHORTS.find((c) => c.id === selectedCohortId) || WINBACK_COHORTS[0];

  function renderSalonExperiencePanel(isInlineMobile = false) {
    if (!activeRec || !activeRecLocation || !activeRecQueue) return null;

    return (
      <section
        className={`bg-white rounded-3xl border-2 border-[#EA1D2C] shadow-xl overflow-hidden ${
          isInlineMobile ? "mt-3" : "sticky top-24"
        }`}
      >
        <div className="px-5 py-3.5 bg-[#111114] text-white flex items-center justify-between gap-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <RestaurantLogo
              id={activeRec.restaurant.id}
              name={activeRec.restaurant.name}
              cuisine={activeRec.restaurant.cuisine}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">
                Check-in no Salão
              </p>
              <h3 className="font-extrabold text-sm leading-tight truncate text-white">
                {activeRec.restaurant.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="bg-white text-zinc-950 font-extrabold text-xs px-2.5 py-1 rounded-full">
              {activeRec.customer_discount}% OFF
            </span>
            {isInlineMobile && (
              <button
                type="button"
                onClick={() => {
                  setActiveRec(null);
                  setActiveCardKey(null);
                }}
                className="text-xs font-extrabold bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 rounded-full cursor-pointer"
              >
                Fechar
              </button>
            )}
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
              activeRecQueue.isFree
                ? "bg-emerald-50/90 border-emerald-200 text-emerald-950"
                : "bg-amber-50/90 border-amber-200 text-amber-950"
            }`}
          >
            <div>
              <p className="text-xs font-extrabold">{activeRecQueue.label}</p>
              <p className="text-[11px] opacity-80">{activeRecQueue.sublabel}</p>
            </div>
            <span
              className={`w-3 h-3 rounded-full shrink-0 ${
                activeRecQueue.isFree ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              }`}
            />
          </div>

          <GoogleMapsWidget
            restaurantName={activeRec.restaurant.name}
            location={activeRecLocation}
          />

          {!lastCheckin ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#111114] text-white flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">
                    {activeRec.restaurant.checkin_mode === "totem"
                      ? "Modo Totem / Balcão"
                      : "Modo QR Code na Mesa"}
                  </span>
                  <p className="text-sm font-extrabold mt-0.5">
                    {activeRec.restaurant.checkin_mode === "totem"
                      ? "Retire sua senha digital sem fila"
                      : "Escaneie na mesa para validar"}
                  </p>
                </div>
                {activeRec.restaurant.checkin_mode === "qrcode" ? (
                  <RealisticQrCode />
                ) : (
                  <div className="px-3.5 py-3 rounded-2xl bg-[#EA1D2C] text-white font-mono text-xs font-extrabold shadow">
                    TOTEM
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-600 mb-1.5">
                  Quantidade de pessoas na mesa
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPartySize(Math.max(1, partySize - 1))}
                    className="w-10 h-10 rounded-xl border border-zinc-200 font-extrabold text-lg hover:bg-zinc-50 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-extrabold text-base w-8 text-center">{partySize}</span>
                  <button
                    type="button"
                    onClick={() => setPartySize(Math.min(30, partySize + 1))}
                    className="w-10 h-10 rounded-xl border border-zinc-200 font-extrabold text-lg hover:bg-zinc-50 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200 space-y-2.5">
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
                className="w-full bg-[#EA1D2C] hover:bg-[#C81422] text-white font-extrabold py-3.5 rounded-2xl text-sm shadow-md transition cursor-pointer"
              >
                {checkingIn
                  ? "Validando check-in no salão..."
                  : `Confirmar Check-in (${activeRec.customer_discount}% OFF)`}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-emerald-800">
                    Passe Digital Validado
                  </span>
                  <span className="font-mono text-xs font-extrabold bg-white px-2.5 py-0.5 rounded-lg border border-emerald-200 text-emerald-900">
                    {lastCheckin.code}
                  </span>
                </div>
                <p className="text-sm font-extrabold text-emerald-950">
                  Benefício ativo: {lastCheckin.applied_discount}% OFF para{" "}
                  {lastCheckin.checkin.party_size} pessoa(s)
                </p>
                {lastCheckin.checkin.phone_masked && (
                  <p className="text-xs text-emerald-700">
                    Celular protegido (LGPD): {lastCheckin.checkin.phone_masked}
                  </p>
                )}
              </div>

              <div className="border-t border-zinc-100 pt-4 space-y-3">
                <div>
                  <h4 className="text-sm font-extrabold text-zinc-900">
                    Como foi sua experiência no salão?
                  </h4>
                  <p className="text-xs text-zinc-500">
                    Sua avaliação libera Giftback automático dentro da margem da loja.
                  </p>
                </div>

                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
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
                  {sendingFeedback
                    ? "Calculando Giftback..."
                    : "Enviar Avaliação e Desbloquear Giftback"}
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
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F7F8] flex flex-col items-center justify-center gap-4">
        <IFoodTopLogo />
        <p className="text-sm font-semibold text-zinc-500">
          Carregando plataforma Comer Fora...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-[#1A1A1A] pb-20 relative">
      <SeasonalAtmosphere
        seasonId={activeSeason}
        onReset={() => setActiveSeason("default")}
      />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E5E8] shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <IFoodTopLogo />
            <div className="h-6 w-[1px] bg-zinc-200" />
            <span className="bg-[#FFF0F1] text-[#EA1D2C] border border-[#EA1D2C]/25 text-xs font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap">
              Comer Fora
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {lastAiEngineStatus}
            </span>
          </div>

          <div className="flex items-center bg-[#EFEFF2] p-1 rounded-full border border-zinc-200">
            <button
              onClick={() => setTab("partner")}
              className={`px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                tab === "partner"
                  ? "bg-[#EA1D2C] text-white shadow-md"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Portal do Parceiro
            </button>
            <button
              onClick={() => setTab("user")}
              className={`px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                tab === "user"
                  ? "bg-[#EA1D2C] text-white shadow-md"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              App do Cliente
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
            {/* Partner Hero Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-[#111114] text-white p-6 sm:p-8 shadow-xl border border-white/10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3.5 py-1 rounded-full text-xs font-bold text-red-200 border border-white/10">
                    <span>iFood para Restaurantes • {restaurants.length} Lojas Integradas em SP</span>
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    Atraia novos públicos, lote datas comemorativas e resgate clientes inativos
                  </h1>
                  <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                    O Gemini AI sugere campanhas para horários vazios, decoração e confraternizações de fim de ano e resgate de leads — sempre protegido pela trava determinística de margem.
                  </p>
                </div>

                <LargeStickerCard
                  src="/sticker-parceiro.gif"
                  alt="Sticker Parceiro iFood"
                  caption="Parceiro iFood"
                />
              </div>
            </section>

            {/* KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">Check-ins no Salão</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-zinc-900">{totalCheckins}</span>
                  <span className="text-[11px] font-bold text-zinc-600 bg-zinc-100 px-2.5 py-0.5 rounded-full">
                    Tempo real
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">Demanda Incremental</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-[#00A268]">{incrementalPct}%</span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    {incrementalCount} novos
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">Eventos & Reativações</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-[#EA1D2C]">
                    {partnerPublishedEvents.length + winbackCampaigns.length}
                  </span>
                  <span className="text-[11px] font-bold text-red-700 bg-[#FFF0F1] px-2.5 py-0.5 rounded-full">
                    Ativos no App
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">Teto Seguro da Loja</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-zinc-900">{effectiveCap}%</span>
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                    Margem mín. {currentRest?.min_margin_percent ?? 0}%
                  </span>
                </div>
              </div>
            </section>

            {/* Storefront Selector */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-600">
                  Lojas Integradas ({restaurants.length} endereços reais em São Paulo)
                </h2>
                <span className="text-xs font-semibold text-zinc-500 hidden sm:inline">
                  Selecione a unidade para gerenciar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {restaurants.map((r) => {
                  const loc = getRestaurantLocation(r.id, r.name);
                  const queue = getQueueForRestaurant(r.id);
                  const isSelected = r.id === currentRest?.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSelectedRestId(r.id);
                        const first = slots.find((s) => s.restaurant_id === r.id);
                        setSelectedSlotId(first ? first.id : null);
                        setLastCampOutput(null);
                        setEventPublishedBanner(null);
                        setWinbackPublishedBanner(null);
                      }}
                      className={`text-left p-4 rounded-3xl border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-white border-[#EA1D2C] ring-2 ring-[#EA1D2C]/20 shadow-lg -translate-y-0.5"
                          : "bg-white border-[#E5E5E8] hover:border-zinc-300 shadow-sm"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <RestaurantLogo id={r.id} name={r.name} cuisine={r.cuisine} size="sm" />
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                            r.comer_fora_active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-zinc-100 text-zinc-500"
                          }`}
                        >
                          {r.checkin_mode}
                        </span>
                      </div>
                      <p className="font-extrabold text-sm text-zinc-900 truncate">{r.name}</p>
                      <p className="text-xs text-zinc-500 truncate mt-0.5">{loc.neighborhood}</p>
                      <p className="text-[11px] font-bold text-zinc-600 truncate mt-1">{queue.label}</p>
                      <div className="mt-2.5 pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] font-bold">
                        <span className="text-[#EA1D2C]">Teto {r.salon_discount_cap}%</span>
                        <span className="text-zinc-500">CMV {r.cmv_percent}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Partner Sub-Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-[#E5E5E8] shadow-sm">
              <button
                onClick={() => setPartnerSubTab("idle")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  partnerSubTab === "idle"
                    ? "bg-zinc-900 text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                1. Operação & Horários Ociosos
              </button>
              <button
                onClick={() => setPartnerSubTab("events")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                  partnerSubTab === "events"
                    ? "bg-[#EA1D2C] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <span>2. Datas Comemorativas, Decoração & Confraternizações</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/15">
                  Reflete no Cliente
                </span>
              </button>
              <button
                onClick={() => setPartnerSubTab("winback")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                  partnerSubTab === "winback"
                    ? "bg-[#EA1D2C] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <span>3. Reativação & Leads (Win-back)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/15">
                  Reflete no Cliente
                </span>
              </button>
            </div>

            {/* Main Partner Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-6">
                {partnerSubTab === "idle" && (
                  <>
                    {currentRest && currentRestLocation && currentRestQueue && (
                      <section className="bg-white rounded-3xl border border-[#E5E5E8] shadow-sm overflow-hidden">
                        <RestaurantStorefrontHeader
                          id={currentRest.id}
                          name={currentRest.name}
                          cuisine={currentRest.cuisine}
                          badgeText={`Ticket R$ ${Number(currentRest.avg_ticket).toFixed(2)}`}
                        />

                        <div className="p-6 space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-4">
                            <div className="flex items-center gap-3">
                              <RestaurantLogo
                                id={currentRest.id}
                                name={currentRest.name}
                                cuisine={currentRest.cuisine}
                                size="md"
                              />
                              <div>
                                <h3 className="text-lg font-extrabold text-zinc-900">
                                  {currentRest.name}
                                </h3>
                                <p className="text-xs font-medium text-zinc-500">
                                  {currentRestLocation.address}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                  <span
                                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                                      currentRestQueue.isFree
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-amber-50 text-amber-800 border-amber-200"
                                    }`}
                                  >
                                    {currentRestQueue.label}
                                  </span>
                                  <span className="text-[11px] text-zinc-500">
                                    CMV {currentRest.cmv_percent}% • Margem Mín.{" "}
                                    {currentRest.min_margin_percent}%
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() =>
                                handleConfigUpdate({
                                  comer_fora_active: !currentRest.comer_fora_active,
                                })
                              }
                              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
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
                              {currentRest.comer_fora_active ? "Ativo no Comer Fora" : "Pausado"}
                            </button>
                          </div>

                          <div>
                            <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-3">
                              Modo de Validação no Salão
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <button
                                onClick={() => handleConfigUpdate({ checkin_mode: "totem" })}
                                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                                  currentRest.checkin_mode === "totem"
                                    ? "border-[#EA1D2C] bg-[#FFF0F1]/60 shadow-sm"
                                    : "border-zinc-200 hover:bg-zinc-50"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-extrabold text-sm text-zinc-900">
                                    Totem / Balcão
                                  </span>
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
                                  Gera senha rápida de balcão para operação ágil e captura opt-in de celular.
                                </p>
                              </button>

                              <button
                                onClick={() => handleConfigUpdate({ checkin_mode: "qrcode" })}
                                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                                  currentRest.checkin_mode === "qrcode"
                                    ? "border-[#EA1D2C] bg-[#FFF0F1]/60 shadow-sm"
                                    : "border-zinc-200 hover:bg-zinc-50"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-extrabold text-sm text-zinc-900">
                                    QR Code na Mesa
                                  </span>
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
                                  Valida desconto direto na mesa do restaurante e libera Giftback ao final.
                                </p>
                              </button>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}

                    {/* Idle Slot AI Generator */}
                    <section className="bg-white p-6 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                            Gemini Flash + Trava Determinística
                          </span>
                          <h3 className="text-lg font-extrabold text-zinc-900 mt-0.5">
                            Gerador de Campanha para Horário Ocioso
                          </h3>
                        </div>
                        <span className="text-xs font-bold bg-zinc-100 text-zinc-700 px-3 py-1 rounded-full">
                          Teto seguro: {effectiveCap}%
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-2">
                          1. Janela ociosa detectada no salão:
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {restSlots.map((s) => {
                            const active = s.id === selectedSlotId;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setSelectedSlotId(s.id)}
                                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                                  active
                                    ? "border-[#EA1D2C] bg-[#FFF0F1]/50"
                                    : "border-zinc-200 hover:border-zinc-300"
                                }`}
                              >
                                <div className="flex items-center justify-between text-xs font-bold">
                                  <span>
                                    {DIAS_SEMANA[Number(s.weekday)] ?? `Dia ${s.weekday}`} •{" "}
                                    {s.start_hour}h–{s.end_hour}h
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

                      <div className="p-4 rounded-2xl bg-[#F7F7F8] border border-zinc-200 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-bold text-zinc-700">
                            2. Desconto Desejado para testar o Guardrail:
                          </label>
                          <div className="flex items-center gap-1.5">
                            {[15, 25, 40].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setDesiredDiscount(preset)}
                                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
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

                        {currentRest && (
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11px] font-semibold text-zinc-500">
                              <span>Unit Economics do Prato (100%)</span>
                              <span>
                                {willTriggerGuardrail ? (
                                  <span className="text-amber-700 font-bold">
                                    Excede teto ({effectiveCap}%) — Guardrail vai cortar!
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 font-bold">
                                    Margem protegida
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="w-full h-3 rounded-full overflow-hidden flex bg-zinc-200">
                              <div
                                style={{ width: `${currentRest.cmv_percent}%` }}
                                className="bg-zinc-700"
                              />
                              <div
                                style={{
                                  width: `${Math.min(
                                    100 - currentRest.cmv_percent,
                                    desiredDiscount
                                  )}%`,
                                }}
                                className={willTriggerGuardrail ? "bg-amber-500" : "bg-[#EA1D2C]"}
                              />
                              <div
                                style={{
                                  width: `${Math.max(
                                    0,
                                    100 - currentRest.cmv_percent - desiredDiscount
                                  )}%`,
                                }}
                                className="bg-emerald-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={handleGenerateCampaign}
                        disabled={generatingCamp || !currentRest}
                        className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-md transition cursor-pointer"
                      >
                        {generatingCamp
                          ? "Gemini gerando oferta e Guardrail validando margem..."
                          : "Gerar Oferta com IA e Publicar no App"}
                      </button>

                      {lastCampOutput && (
                        <div className="p-5 rounded-2xl border-2 border-amber-300 bg-amber-50/80 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                              Auditoria do Guardrail
                            </span>
                            <span className="text-[11px] font-bold bg-white px-2.5 py-0.5 rounded-full border border-amber-200 text-zinc-700">
                              Fonte: {lastCampOutput.ai_source}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white p-3 rounded-xl border border-amber-200">
                              <span className="text-[11px] text-zinc-500 block">Solicitado</span>
                              <strong className="text-lg font-extrabold text-zinc-400 line-through">
                                {lastCampOutput.guardrail.requested}%
                              </strong>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-emerald-300">
                              <span className="text-[11px] text-emerald-700 font-bold block">
                                Aprovado pelo Código
                              </span>
                              <strong className="text-lg font-extrabold text-emerald-600">
                                {lastCampOutput.guardrail.approved}% OFF
                              </strong>
                            </div>
                          </div>

                          {lastCampOutput.rationale && (
                            <p className="text-xs text-zinc-700 bg-white p-3 rounded-xl border border-amber-200/70">
                              <strong>Racional da IA:</strong> {lastCampOutput.rationale}
                            </p>
                          )}

                          {lastCampOutput.guardrail.applied && (
                            <p className="text-xs font-bold text-amber-950 bg-amber-200/70 px-3 py-2 rounded-xl">
                              Trava ativada: {lastCampOutput.guardrail.reasons.join(" • ")}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="pt-2 space-y-2.5">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                          Campanhas Ativas na Loja ({restCampaigns.length})
                        </h4>
                        {restCampaigns.map((c) => {
                          const meta = parseCampaignMeta(c);
                          return (
                            <div
                              key={c.id}
                              className="flex items-center justify-between p-4 rounded-2xl bg-[#F7F7F8] border border-zinc-200 gap-4"
                            >
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-extrabold text-sm text-zinc-900">
                                    {meta.cleanTitle}
                                  </p>
                                  {meta.kind === "event" && (
                                    <span className="text-[10px] font-bold bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full">
                                      Evento Sazonal
                                    </span>
                                  )}
                                  {meta.kind === "winback" && (
                                    <span className="text-[10px] font-bold bg-purple-100 text-purple-900 px-2 py-0.5 rounded-full">
                                      Reativação CRM
                                    </span>
                                  )}
                                  {c.guardrail_applied && (
                                    <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                                      Cortado de {c.ai_discount_percent}%
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-zinc-600">{c.description}</p>
                              </div>
                              <span className="bg-[#EA1D2C] text-white font-extrabold text-xs px-3.5 py-2 rounded-xl whitespace-nowrap shadow-sm">
                                {c.discount_percent}% OFF
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </>
                )}

                {partnerSubTab === "events" && currentRest && currentPlaybook && (
                  <section className="bg-white p-6 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-4">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                          Planejamento Sazonal & Grupos • {currentRest.name}
                        </span>
                        <h3 className="text-xl font-extrabold text-zinc-900 mt-0.5">
                          Datas Comemorativas, Decoração & Confraternizações
                        </h3>
                        <p className="text-xs text-zinc-500 mt-1">
                          A IA monta o pacote de atração, sugere a ambientação física do salão e publica no Calendário do Cliente.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAskGeminiForSeasonalEvent}
                        disabled={generatingAiEvent}
                        className="text-xs font-extrabold bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-xl transition cursor-pointer"
                      >
                        {generatingAiEvent ? "Consultando Gemini..." : "Refinar Ideia com Gemini"}
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-600 mb-2">
                        1. Escolha a Data Comemorativa ou Sazonalidade:
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {(["dezembro", "namorados", "carnaval", "maes", "halloween"] as SeasonId[]).map(
                          (sId) => {
                            const s = SEASONS[sId];
                            const selected = eventSeasonId === sId;
                            return (
                              <button
                                key={sId}
                                type="button"
                                onClick={() => setEventSeasonId(sId)}
                                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                                  selected
                                    ? "border-[#EA1D2C] bg-[#FFF0F1]/60 ring-1 ring-[#EA1D2C]/30"
                                    : "border-zinc-200 hover:bg-zinc-50"
                                }`}
                              >
                                <span className="text-[10px] font-extrabold uppercase text-[#EA1D2C] block">
                                  {s.monthLabel}
                                </span>
                                <span className="text-xs font-extrabold text-zinc-900 mt-0.5 block">
                                  {s.label}
                                </span>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F7F7F8] border border-zinc-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-zinc-900">
                          Sugestão de Decoração & Experiência no Salão (IA)
                        </span>
                        <span className="text-[11px] font-bold text-[#EA1D2C]">
                          {SEASONS[eventSeasonId].badge}
                        </span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-zinc-700">
                        {currentPlaybook.decorChecklist.map((tip, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#EA1D2C] mt-1.5 shrink-0" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-2 border-t border-zinc-200/80">
                        <p className="text-[11px] font-bold text-zinc-500">
                          Convite pronto para empresas e grupos (Confraternização):
                        </p>
                        <p className="text-xs italic text-zinc-800 bg-white p-3 rounded-xl border border-zinc-200 mt-1">
                          &ldquo;{currentPlaybook.inviteMessage}&rdquo;
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Data & Horário do Evento
                        </label>
                        <input
                          type="text"
                          value={eventDateLabel}
                          onChange={(e) => setEventDateLabel(e.target.value)}
                          className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold bg-[#F7F7F8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Vagas / Lugares (Confraternização)
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={80}
                          value={eventGroupSize}
                          onChange={(e) => setEventGroupSize(Number(e.target.value))}
                          className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold bg-[#F7F7F8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Benefício Grupo (% OFF)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={50}
                          value={eventDiscount}
                          onChange={(e) => setEventDiscount(Number(e.target.value))}
                          className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold bg-[#F7F7F8]"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Título do Evento no Calendário do Cliente
                        </label>
                        <input
                          type="text"
                          value={eventTitle}
                          onChange={(e) => setEventTitle(e.target.value)}
                          className="w-full border border-zinc-200 rounded-xl px-3.5 py-2.5 text-xs font-bold bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Descrição do Pacote & Decoração
                        </label>
                        <textarea
                          rows={2}
                          value={eventDescription}
                          onChange={(e) => setEventDescription(e.target.value)}
                          className="w-full border border-zinc-200 rounded-xl px-3.5 py-2 text-xs bg-white"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handlePublishSeasonalEvent}
                      disabled={publishingEvent}
                      className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-md transition cursor-pointer"
                    >
                      {publishingEvent
                        ? "Publicando no Calendário do Cliente..."
                        : "Publicar Data Especial no Calendário do Cliente"}
                    </button>

                    {eventPublishedBanner && (
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs font-extrabold text-emerald-900">
                          {eventPublishedBanner}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSeason(eventSeasonId);
                            setTab("user");
                            setUserSubTab("calendar");
                          }}
                          className="text-xs font-extrabold bg-emerald-700 text-white px-3.5 py-2 rounded-xl hover:bg-emerald-800 transition cursor-pointer"
                        >
                          Ver no App do Cliente ↗
                        </button>
                      </div>
                    )}
                  </section>
                )}

                {partnerSubTab === "winback" && currentRest && (
                  <section className="bg-white p-6 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-4">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                          CRM Inteligente & Retenção • {currentRest.name}
                        </span>
                        <h3 className="text-xl font-extrabold text-zinc-900 mt-0.5">
                          Resgate de Clientes Inativos & Leads da Região
                        </h3>
                        <p className="text-xs text-zinc-500 mt-1">
                          Identifique quem parou de pedir ou leads locais e dispare um convite presencial com margem protegida.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAskGeminiForWinback}
                        disabled={generatingAiWinback}
                        className="text-xs font-extrabold bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-xl transition cursor-pointer"
                      >
                        {generatingAiWinback ? "Gerando copy..." : "Gerar Mensagem com Gemini"}
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <label className="block text-xs font-bold text-zinc-600">
                        1. Selecione a base de clientes perdidos ou leads:
                      </label>
                      {WINBACK_COHORTS.map((cohort) => {
                        const selected = cohort.id === selectedCohortId;
                        return (
                          <button
                            key={cohort.id}
                            type="button"
                            onClick={() => {
                              setSelectedCohortId(cohort.id);
                              setWinbackCopy(cohort.defaultHook);
                            }}
                            className={`w-full p-4 rounded-2xl border text-left transition cursor-pointer ${
                              selected
                                ? "border-[#EA1D2C] bg-[#FFF0F1]/60"
                                : "border-zinc-200 hover:bg-zinc-50"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-zinc-900">
                                {cohort.name}
                              </span>
                              <span className="text-[11px] font-extrabold bg-zinc-900 text-white px-2.5 py-0.5 rounded-full">
                                {cohort.audienceSize} contatos
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-500 mt-1">
                              Segmento: <strong>{cohort.type}</strong> • Canal:{" "}
                              {cohort.recommendedChannel}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          2. Mensagem de Resgate gerada pela IA:
                        </label>
                        <textarea
                          rows={2}
                          value={winbackCopy}
                          onChange={(e) => setWinbackCopy(e.target.value)}
                          className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-xs bg-[#F7F7F8] focus:bg-white outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Incentivo de Retorno (% OFF)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={50}
                          value={winbackDiscount}
                          onChange={(e) => setWinbackDiscount(Number(e.target.value))}
                          className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-sm font-extrabold bg-[#F7F7F8]"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handlePublishWinback}
                      disabled={publishingWinback}
                      className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-md transition cursor-pointer"
                    >
                      {publishingWinback
                        ? "Disparando campanha de reativação..."
                        : `Disparar Resgate para ${currentCohort.audienceSize} Contatos e Publicar no App`}
                    </button>

                    {winbackPublishedBanner && (
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs font-extrabold text-emerald-900">
                          {winbackPublishedBanner}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTab("user");
                            setUserSubTab("winback");
                          }}
                          className="text-xs font-extrabold bg-emerald-700 text-white px-3.5 py-2 rounded-xl hover:bg-emerald-800 transition cursor-pointer"
                        >
                          Ver no App do Cliente ↗
                        </button>
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* Right 4 cols: Live Telemetry */}
              <div className="lg:col-span-4 space-y-6">
                <section className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-zinc-900">Check-ins em Tempo Real</h3>
                    <span className="text-[11px] font-extrabold text-[#EA1D2C]">
                      {checkins.length} registros
                    </span>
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
                          className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200/80 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {r && (
                                <RestaurantLogo
                                  id={r.id}
                                  name={r.name}
                                  cuisine={r.cuisine}
                                  size="sm"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-extrabold text-zinc-900 truncate">
                                  {r?.name || "Restaurante"}
                                </p>
                                <p className="text-zinc-500 truncate">
                                  {p?.name || "Cliente"} • {ck.party_size}p
                                </p>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                                ck.is_incremental
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {ck.is_incremental ? "Incremental" : "Recorrente"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t border-zinc-200/60">
                            <span className="uppercase font-bold text-zinc-700">{ck.mode}</span>
                            <span>
                              {ck.phone_masked ? `LGPD: ${ck.phone_masked}` : "Sem celular"}
                            </span>
                            {ck.giftback_cents > 0 && (
                              <span className="font-extrabold text-[#EA1D2C]">
                                +R$ {(ck.giftback_cents / 100).toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-3">
                  <h3 className="text-sm font-extrabold text-zinc-900">
                    Gatilhos de CRM Pós-Visita
                  </h3>
                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {feedbacks.length === 0 && (
                      <p className="text-xs text-zinc-400 py-4 text-center">
                        Nenhuma avaliação enviada ainda.
                      </p>
                    )}
                    {feedbacks.slice(0, 10).map((fb) => (
                      <div
                        key={fb.id}
                        className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200/80 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-amber-500">{"★".repeat(fb.rating)}</span>
                          <span className="capitalize text-zinc-500 text-[11px]">
                            {fb.sentiment}
                          </span>
                        </div>
                        {fb.comment && (
                          <p className="text-zinc-700 italic">&ldquo;{fb.comment}&rdquo;</p>
                        )}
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
          /* CONSUMER APP VIEW */
          <>
            {/* Dynamic Seasonal Hero Banner */}
            <section
              className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${currentSeasonTheme.heroGradient} text-white p-6 sm:p-8 shadow-xl transition-all duration-500`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="inline-flex items-center gap-2 bg-black/25 backdrop-blur-sm px-3.5 py-1 rounded-full text-xs font-extrabold">
                    <span>
                      iFood Comer Fora • {currentSeasonTheme.badge} ({currentSeasonTheme.monthLabel})
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    {activeSeason === "dezembro"
                      ? "Reserve sua confraternização de fim de ano com clima natalino"
                      : activeSeason === "halloween"
                        ? "Noite de Halloween com abóboras, teias e drinks especiais"
                        : activeSeason === "maes"
                          ? "Almoço especial de Dia das Mães com rosas vermelhas"
                          : activeSeason === "carnaval"
                            ? "Esquenta e pós-bloco de Carnaval com benefício no salão"
                            : "Descubra restaurantes ao seu redor em tempo real"}
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                    Use o Modo Tempo Real perto de eventos gastronômicos ou shoppings, planeje roteiros com o Concierge IA ou explore datas comemorativas temáticas.
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-bold text-white/75 mr-1">
                      Clima do site:
                    </span>
                    {(
                      ["default", "dezembro", "namorados", "carnaval", "maes", "halloween"] as SeasonId[]
                    ).map((sId) => (
                      <button
                        key={sId}
                        type="button"
                        onClick={() => setActiveSeason(sId)}
                        className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full transition cursor-pointer ${
                          activeSeason === sId
                            ? "bg-white text-zinc-950 shadow"
                            : "bg-black/25 text-white hover:bg-black/40"
                        }`}
                      >
                        {SEASONS[sId].monthLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <LargeStickerCard
                  src="/sticker-cliente.gif"
                  alt="Sticker Cliente iFood"
                  caption="Tô no iFood"
                />
              </div>
            </section>

            {/* Consumer Sub-Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-[#E5E5E8] shadow-sm">
              <button
                onClick={() => setUserSubTab("realtime")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                  userSubTab === "realtime"
                    ? "bg-[#EA1D2C] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>1. Modo Tempo Real (Perto de Mim)</span>
              </button>
              <button
                onClick={() => setUserSubTab("concierge")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  userSubTab === "concierge"
                    ? "bg-[#EA1D2C] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                2. Concierge & Roteiros
              </button>
              <button
                onClick={() => setUserSubTab("calendar")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                  userSubTab === "calendar"
                    ? "bg-[#EA1D2C] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <span>3. Calendário & Datas Especiais</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/15">
                  {allCalendarEvents.length}
                </span>
              </button>
              <button
                onClick={() => setUserSubTab("winback")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                  userSubTab === "winback"
                    ? "bg-[#EA1D2C] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <span>4. Convites VIP & Reativação</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/15">
                  {winbackCampaigns.length}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 7 cols */}
              <div className="lg:col-span-7 space-y-6">
                {userSubTab === "realtime" && (
                  <section className="bg-white p-6 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-4">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                          Geolocalização + Eventos Gastronômicos + IA
                        </span>
                        <h2 className="text-xl font-extrabold text-zinc-900 mt-0.5">
                          Modo Tempo Real: Onde você está agora?
                        </h2>
                        <p className="text-xs text-zinc-500 mt-1">
                          Ative o GPS ou informe o evento gastronômico/shopping em que você está para a IA traçar o melhor roteiro ao seu redor.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRequestBrowserGps}
                        disabled={gpsLoading}
                        className="bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                      >
                        {gpsLoading ? "Buscando GPS..." : "Usar meu GPS agora"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 mb-1.5">
                          Perfil do Cliente
                        </label>
                        <select
                          value={selectedPersonaId}
                          onChange={(e) => setSelectedPersonaId(e.target.value)}
                          className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold bg-[#F7F7F8]"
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
                          Localização / Evento / Shopping Atual
                        </label>
                        <input
                          type="text"
                          value={realtimeLocationLabel}
                          onChange={(e) => handleManualLocationChange(e.target.value)}
                          placeholder="Digite o shopping, bairro ou evento..."
                          className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-zinc-500">
                          Atalhos de Eventos Gastronômicos & Shoppings em SP:
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {gpsStatusText}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {REALTIME_HUBS.map((hub) => {
                          const active = realtimeLocationLabel === hub.name;
                          return (
                            <button
                              key={hub.id}
                              type="button"
                              onClick={() => {
                                setRealtimeLocationLabel(hub.name);
                                setRealtimeCoords({ lat: hub.lat, lng: hub.lng });
                                setRealtimeIntent(hub.contextHint);
                                setGpsStatusText(`Ponto fixado em ${hub.neighborhood}`);
                              }}
                              className={`text-xs font-extrabold px-3 py-1.5 rounded-full border transition cursor-pointer ${
                                active
                                  ? "bg-[#EA1D2C] text-white border-[#EA1D2C]"
                                  : "bg-[#F7F7F8] text-zinc-700 border-zinc-200 hover:bg-[#FFF0F1] hover:text-[#EA1D2C]"
                              }`}
                            >
                              {hub.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 mb-1.5">
                        O que você procura neste momento?
                      </label>
                      <textarea
                        rows={2}
                        value={realtimeIntent}
                        onChange={(e) => setRealtimeIntent(e.target.value)}
                        className="w-full border border-zinc-200 rounded-2xl px-4 py-2.5 text-xs bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                      />
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F7F7F8] border border-zinc-200 space-y-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 block">
                        Radar ao vivo ao redor de {realtimeLocationLabel}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {nearestRestaurants.slice(0, 3).map((item) => (
                          <div
                            key={item.restaurant.id}
                            className="bg-white p-2.5 rounded-xl border border-zinc-200 text-xs"
                          >
                            <p className="font-extrabold text-zinc-900 truncate">
                              {item.restaurant.name}
                            </p>
                            <p className="text-[11px] font-bold text-[#EA1D2C]">
                              {formatTravelEstimate(item.distanceKm)}
                            </p>
                            <p className="text-[10px] text-zinc-500 truncate">
                              {item.location.neighborhood}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={handleRealtimeSearch}
                      disabled={recommending}
                      className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-md transition cursor-pointer"
                    >
                      {recommending
                        ? "Gemini analisando localização, trânsito e lotação..."
                        : "Gerar Roteiro Inteligente Perto de Mim"}
                    </button>
                  </section>
                )}

                {userSubTab === "concierge" && (
                  <section className="bg-white p-6 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-4">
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
                          Região ou Polo (Opcional)
                        </label>
                        <select
                          value={selectedMallId}
                          onChange={(e) => setSelectedMallId(e.target.value)}
                          className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-sm font-semibold bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                        >
                          <option value="">
                            Todos os roteiros (Rua, Escritório e Shoppings)
                          </option>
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
                        Conte seu roteiro ou ocasião
                      </label>
                      <textarea
                        rows={2}
                        value={planText}
                        onChange={(e) => setPlanText(e.target.value)}
                        placeholder="Ex: Quero um almoço rápido perto do trabalho, um jantar romântico ou confraternização..."
                        className="w-full border border-zinc-200 rounded-2xl px-4 py-3 text-sm bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                      />
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        {[
                          "Almoço executivo rápido entre reuniões",
                          "Confraternização de fim de ano com a equipe",
                          "Jantar especial a dois hoje à noite",
                          "Happy hour com amigos pós-expediente",
                          "Cinema às 16h + lanche no shopping",
                        ].map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setPlanText(chip)}
                            className="text-xs font-bold bg-[#F7F7F8] hover:bg-[#FFF0F1] hover:text-[#EA1D2C] border border-zinc-200 px-3 py-1.5 rounded-full transition cursor-pointer"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={handleRecommend}
                      disabled={recommending}
                      className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-md transition cursor-pointer"
                    >
                      {recommending
                        ? "Concierge IA analisando roteiro e benefícios..."
                        : "Encontrar Restaurantes Agora"}
                    </button>
                  </section>
                )}

                {/* Shared Recommendations List for Realtime & Concierge */}
                {(userSubTab === "realtime" || userSubTab === "concierge") &&
                  recommendations.length > 0 && (
                    <section className="space-y-4">
                      <div className="flex items-center justify-between px-1">
                        <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-600">
                          Roteiros Recomendados ({recommendations.length})
                        </h2>
                        {recSource && (
                          <span className="text-[11px] font-bold text-zinc-500">
                            Motor IA: {recSource}
                          </span>
                        )}
                      </div>

                      {recommendations.map((rec, index) => {
                        const loc = getRestaurantLocation(
                          rec.restaurant.id,
                          rec.restaurant.name
                        );
                        const queue = getQueueForRestaurant(rec.restaurant.id);
                        const cardKey = `rec-${rec.restaurant.id}`;
                        const isCardActive = activeCardKey === cardKey;

                        return (
                          <div key={rec.restaurant.id} className="space-y-2">
                            <div
                              className={`bg-white rounded-3xl border overflow-hidden transition-all ${
                                isCardActive
                                  ? "border-[#EA1D2C] ring-2 ring-[#EA1D2C]/20 shadow-lg"
                                  : "border-[#E5E5E8] shadow-sm hover:shadow-md"
                              }`}
                            >
                              <RestaurantStorefrontHeader
                                id={rec.restaurant.id}
                                name={rec.restaurant.name}
                                cuisine={rec.restaurant.cuisine}
                                badgeText={
                                  rec.customer_discount > 0
                                    ? `${rec.customer_discount}% OFF no Salão`
                                    : `Ticket R$ ${Number(rec.restaurant.avg_ticket).toFixed(0)}`
                                }
                              />

                              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {index === 0 && (
                                      <span className="text-[10px] font-extrabold uppercase bg-[#EA1D2C] text-white px-2.5 py-0.5 rounded-full">
                                        Melhor Escolha IA
                                      </span>
                                    )}
                                    {typeof rec.distanceKm === "number" && (
                                      <span className="text-xs font-extrabold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                                        {formatTravelEstimate(rec.distanceKm)}
                                      </span>
                                    )}
                                    <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                      {rec.match_score}% Match
                                    </span>
                                    <span
                                      className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                                        queue.isFree
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                          : "bg-amber-50 text-amber-800 border-amber-200"
                                      }`}
                                    >
                                      {queue.label}
                                    </span>
                                  </div>

                                  <p className="text-xs font-bold text-zinc-600">
                                    {loc.address} •{" "}
                                    <span className="text-zinc-400 font-semibold">
                                      {loc.reference}
                                    </span>
                                  </p>

                                  <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed">
                                    {rec.reason}
                                  </p>

                                  <div className="inline-block bg-[#F7F7F8] border border-zinc-200 rounded-xl px-3 py-1.5 text-xs">
                                    <span className="text-zinc-500">Sugestão do chef:</span>{" "}
                                    <strong className="text-zinc-900">{rec.suggested_dish}</strong>
                                  </div>
                                </div>

                                <div className="flex sm:flex-col items-stretch gap-2 shrink-0">
                                  <button
                                    onClick={() => {
                                      setActiveRec(rec);
                                      setActiveCardKey(cardKey);
                                      setLastCheckin(null);
                                      setLastFeedback(null);
                                    }}
                                    className="bg-[#EA1D2C] hover:bg-[#C81422] text-white text-xs font-extrabold px-5 py-3 rounded-2xl whitespace-nowrap shadow-md transition cursor-pointer"
                                  >
                                    Ir para o Salão
                                  </button>
                                  <a
                                    href={loc.directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-[#F7F7F8] hover:bg-blue-50 text-blue-700 border border-zinc-200 hover:border-blue-200 text-xs font-extrabold px-4 py-2.5 rounded-2xl text-center whitespace-nowrap transition"
                                  >
                                    Como chegar ↗
                                  </a>
                                </div>
                              </div>
                            </div>

                            {/* Mobile Inline Drawer: opens directly below the clicked restaurant card */}
                            {isCardActive && (
                              <div className="lg:hidden">{renderSalonExperiencePanel(true)}</div>
                            )}
                          </div>
                        );
                      })}
                    </section>
                  )}

                {userSubTab === "calendar" && (
                  <section className="space-y-4">
                    <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                            Agenda Sazonal & Reservas de Grupo
                          </span>
                          <h2 className="text-lg font-extrabold text-zinc-900">
                            Calendário de Datas Comemorativas
                          </h2>
                        </div>
                        <span className="text-xs text-zinc-500">
                          Clique em uma data para ativar o clima e decorações
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCalendarFilterSeason("all");
                            setActiveSeason("default");
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                            calendarFilterSeason === "all"
                              ? "bg-zinc-900 text-white"
                              : "bg-[#F7F7F8] text-zinc-700 hover:bg-zinc-200"
                          }`}
                        >
                          Todas as Datas
                        </button>
                        {(
                          ["dezembro", "namorados", "carnaval", "maes", "halloween"] as SeasonId[]
                        ).map((sId) => (
                          <button
                            key={sId}
                            type="button"
                            onClick={() => {
                              setCalendarFilterSeason(sId);
                              setActiveSeason(sId);
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                              calendarFilterSeason === sId
                                ? "bg-[#EA1D2C] text-white shadow-sm"
                                : "bg-[#F7F7F8] text-zinc-700 hover:bg-[#FFF0F1] hover:text-[#EA1D2C]"
                            }`}
                          >
                            {SEASONS[sId].monthLabel} • {SEASONS[sId].label.split("&")[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredCalendarEvents.map((ev) => {
                      const seasonCfg = SEASONS[ev.seasonId];
                      const loc = getRestaurantLocation(ev.restaurantId, ev.restaurantName);
                      const isCardActive = activeCardKey === `cal-${ev.id}`;
                      return (
                        <div key={ev.id} className="space-y-2">
                          <div className="bg-white rounded-3xl border border-[#E5E5E8] shadow-sm overflow-hidden">
                            <div className="px-5 py-3 bg-[#111114] text-white flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
                              <div className="flex items-center gap-2 text-xs font-extrabold">
                                <span>{ev.dateLabel}</span>
                                {ev.isPartnerPublished && (
                                  <span className="bg-[#EA1D2C] text-white text-[10px] px-2 py-0.5 rounded-full">
                                    Publicado pelo Parceiro
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-extrabold bg-white/15 px-3 py-0.5 rounded-full">
                                {ev.availableSpots} vagas • {ev.discountPercent}% OFF
                              </span>
                            </div>

                            <div className="p-5 space-y-3">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-3">
                                  <RestaurantLogo
                                    id={ev.restaurantId}
                                    name={ev.restaurantName}
                                    cuisine={ev.title}
                                    size="sm"
                                  />
                                  <div>
                                    <h3 className="font-extrabold text-base text-zinc-900">
                                      {ev.title}
                                    </h3>
                                    <p className="text-xs font-semibold text-zinc-500">
                                      {ev.restaurantName} • {loc.address}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-zinc-700">{ev.description}</p>

                              <div className="p-3 rounded-2xl bg-[#F7F7F8] border border-zinc-200 text-xs text-zinc-700">
                                <strong className="text-zinc-900">Ambientação do salão:</strong>{" "}
                                {ev.decorHighlight}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setActiveSeason(ev.seasonId)}
                                  className="text-xs font-extrabold text-zinc-700 hover:text-[#EA1D2C] underline cursor-pointer"
                                >
                                  Ativar clima de {seasonCfg.monthLabel} no site
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSelectCalendarEventForCheckin(ev)}
                                  className="bg-[#EA1D2C] hover:bg-[#C81422] text-white text-xs font-extrabold px-5 py-2.5 rounded-2xl shadow-sm transition cursor-pointer"
                                >
                                  Reservar & Ir para o Salão
                                </button>
                              </div>
                            </div>
                          </div>

                          {isCardActive && (
                            <div className="lg:hidden">{renderSalonExperiencePanel(true)}</div>
                          )}
                        </div>
                      );
                    })}
                  </section>
                )}

                {userSubTab === "winback" && (
                  <section className="space-y-4">
                    <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                        Clube de Retorno & Boas-Vindas
                      </span>
                      <h2 className="text-lg font-extrabold text-zinc-900 mt-0.5">
                        Convites Exclusivos dos Restaurantes para Você
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1">
                        Campanhas de reativação e boas-vindas criadas pelos parceiros no portal refletem aqui em tempo real.
                      </p>
                    </div>

                    {winbackCampaigns.length === 0 ? (
                      <div className="bg-white p-8 rounded-3xl border border-[#E5E5E8] text-center space-y-3">
                        <p className="text-sm font-extrabold text-zinc-900">
                          Nenhum convite de reativação publicado ainda
                        </p>
                        <p className="text-xs text-zinc-500 max-w-md mx-auto">
                          Vá em <strong>Portal do Parceiro &rarr; Reativação &amp; Leads (Win-back)</strong>, dispare uma campanha para clientes inativos e ela aparecerá aqui automaticamente.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTab("partner");
                            setPartnerSubTab("winback");
                          }}
                          className="bg-zinc-900 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl cursor-pointer"
                        >
                          Criar Campanha de Reativação no Parceiro
                        </button>
                      </div>
                    ) : (
                      winbackCampaigns.map((item) => {
                        const rest = item.restaurant!;
                        const loc = getRestaurantLocation(rest.id, rest.name);
                        const isCardActive = activeCardKey === `wb-${item.raw.id}`;
                        return (
                          <div key={item.raw.id} className="space-y-2">
                            <div className="bg-white rounded-3xl border border-[#E5E5E8] shadow-sm overflow-hidden">
                              <RestaurantStorefrontHeader
                                id={rest.id}
                                name={rest.name}
                                cuisine={rest.cuisine}
                                badgeText={`${item.raw.discount_percent}% OFF VIP`}
                              />
                              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-2">
                                  <span className="inline-block text-[10px] font-extrabold uppercase bg-purple-100 text-purple-900 px-2.5 py-0.5 rounded-full">
                                    Convite de Reativação CRM
                                  </span>
                                  <h3 className="font-extrabold text-base text-zinc-900">
                                    {item.meta.cleanTitle}
                                  </h3>
                                  <p className="text-xs text-zinc-700">{item.raw.description}</p>
                                  <p className="text-xs font-semibold text-zinc-500">
                                    {loc.address}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectWinbackForCheckin({
                                      raw: item.raw,
                                      meta: item.meta,
                                      restaurant: rest,
                                    })
                                  }
                                  className="bg-[#EA1D2C] hover:bg-[#C81422] text-white text-xs font-extrabold px-5 py-3 rounded-2xl whitespace-nowrap shadow-md transition cursor-pointer"
                                >
                                  Resgatar no Salão
                                </button>
                              </div>
                            </div>

                            {isCardActive && (
                              <div className="lg:hidden">{renderSalonExperiencePanel(true)}</div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </section>
                )}
              </div>

              {/* Right 5 cols: Desktop Sticky Salon Panel */}
              <div className="hidden lg:block lg:col-span-5">
                {activeRec ? (
                  renderSalonExperiencePanel(false)
                ) : (
                  <section className="bg-white p-6 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-3">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                      Guia Rápido da Experiência
                    </span>
                    <h3 className="text-base font-extrabold text-zinc-900">
                      Explore os 4 fluxos do App do Cliente
                    </h3>
                    <ol className="text-xs text-zinc-600 space-y-2.5 list-decimal list-inside leading-relaxed">
                      <li>
                        <strong>Modo Tempo Real (Perto de Mim):</strong> Ative o GPS ou selecione um evento gastronômico/shopping para a IA sugerir restaurantes próximos com distância exata.
                      </li>
                      <li>
                        <strong>Concierge &amp; Roteiros:</strong> Descreva qualquer ocasião em texto livre e veja o ranking da IA, lotação e mapa.
                      </li>
                      <li>
                        <strong>Calendário &amp; Datas Especiais:</strong> Clique em <strong>Dezembro</strong> (neve + gorro de Papai Noel), <strong>Outubro</strong> (abóboras + teia de aranha), <strong>Maio</strong> (rosas vermelhas), <strong>Junho</strong> (corações) ou <strong>Fevereiro</strong> (trombeta com confete).
                      </li>
                      <li>
                        <strong>Convites VIP &amp; Reativação:</strong> Resgate as campanhas de Win-back disparadas pelo restaurante.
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
