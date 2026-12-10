"use client";

import { useEffect, useState, useCallback, useRef } from "react";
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
  SP_FALLBACK_HUB,
} from "@/lib/restaurantMeta";
import {
  SEASONS,
  SEASON_LIST,
  DEFAULT_CALENDAR_EVENTS,
  WINBACK_COHORTS,
  generatePartnerPlaybook,
  parseCampaignMeta,
  applyCalendarGuardrail,
  isEventPast,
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
  kind?: string | null;
  season_id?: string | null;
  max_spots?: number | null;
  event_date_label?: string | null;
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
  calendarEventId?: string;
  orders_30d: number;
  is_incremental: boolean;
  customer_discount: number;
  match_score: number;
  reason: string;
  suggested_dish: string;
  distanceKm?: number;
  requiresReservation?: boolean;
  availableSpots?: number;
};

type GuardrailDecision = {
  requested: number;
  approved: number;
  applied: boolean;
  reasons: string[];
};

type CampaignDraftPreview = {
  title: string;
  description: string;
  slot_id: number;
  rationale: string;
  ai_source: string;
  ai_error?: string;
  guardrail: GuardrailDecision;
};

type ActiveReservation = {
  code: string;
  targetId: string;
  restaurantId: string;
  partySize: number;
  dateLabel: string;
  createdAt: string;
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

function formatAiSourceLabel(source?: string | null): string {
  if (!source) return "Aguardando IA";
  if (source === "ai") return "Gemini AI • Ao vivo";
  if (source === "cache") return "Gemini AI • Cache";
  if (source === "fallback") return "Fallback Determinístico";
  return `Motor: ${source}`;
}

function formatBrPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function previewMaskedPhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `(${digits.slice(0, 2)}) 9****-${digits.slice(-4)}`;
}

function formatIsoToPtBr(isoDate: string): string {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function extractIsoFromLabel(label: string, fallbackIso: string): string {
  const brMatch = label.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (brMatch) {
    return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  }
  return fallbackIso;
}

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

function getHeroHeadline(seasonId: SeasonId): string {
  switch (seasonId) {
    case "dezembro":
      return "Reserve sua confraternização de fim de ano com clima natalino";
    case "criancas":
      return "Dia das Crianças com balões, combos kids e diversão em família";
    case "pascoa":
      return "Almoço de Páscoa especial com menu em família e mimos de chocolate";
    case "maes":
      return "Almoço especial de Dia das Mães com rosas vermelhas";
    case "namorados":
      return "Jantar especial de Dia dos Namorados à luz de velas";
    case "junina":
      return "Arraiá gastronômico com pratos típicos e clima de Festa Junina";
    case "pais":
      return "Celebre o Dia dos Pais com cortes na brasa e brinde no salão";
    case "carnaval":
      return "Esquenta e pós-bloco de Carnaval com benefício no salão";
    case "halloween":
      return "Noite de Halloween com abóboras, teias e drinks especiais";
    default:
      return "Descubra restaurantes ao seu redor em tempo real";
  }
}

export default function ComerForaApp() {
  const [todayISO, setTodayISO] = useState<string>("2026-12-10");

  const [tab, setTab] = useState<"partner" | "user">("partner");
  const [partnerSubTab, setPartnerSubTab] = useState<"idle" | "events" | "winback">("idle");
  const [userSubTab, setUserSubTab] = useState<"realtime" | "concierge" | "calendar" | "winback">(
    "realtime"
  );
  const [activeSeason, setActiveSeason] = useState<SeasonId>("default");
  const [lastAiEngineStatus, setLastAiEngineStatus] = useState<string>("Aguardando chamada IA");
  const [resettingDemo, setResettingDemo] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [malls, setMalls] = useState<Mall[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [slots, setSlots] = useState<IdleSlot[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);

  // Partner Idle Campaign state (2-step: Draft -> Review -> Publish)
  const [selectedRestId, setSelectedRestId] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [idlePromoDate, setIdlePromoDate] = useState<string>(todayISO);
  const [desiredDiscount, setDesiredDiscount] = useState(40);
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [publishingDraft, setPublishingDraft] = useState(false);
  const [draftPreview, setDraftPreview] = useState<CampaignDraftPreview | null>(null);
  const [lastCampOutput, setLastCampOutput] = useState<{
    campaign: Campaign;
    guardrail: GuardrailDecision;
    rationale?: string;
    ai_source?: string;
  } | null>(null);

  // Partner Seasonal Events & Confraternização state
  const [eventSeasonId, setEventSeasonId] = useState<SeasonId>("dezembro");
  const [eventDateISO, setEventDateISO] = useState<string>("2026-12-19");
  const [eventDateLabel, setEventDateLabel] = useState("19/12/2026 • Sábado (20h00)");
  const [eventSlotId, setEventSlotId] = useState<number | null>(null);
  const [eventGroupSize, setEventGroupSize] = useState(12);
  const [eventDiscount, setEventDiscount] = useState(20);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [eventAiSource, setEventAiSource] = useState<string | null>(null);
  const [generatingAiEvent, setGeneratingAiEvent] = useState(false);
  const [publishingEvent, setPublishingEvent] = useState(false);
  const [eventPublishedBanner, setEventPublishedBanner] = useState<string | null>(null);
  const eventCustomizedRef = useRef(false);

  // Partner Win-back / Leads state
  const [selectedCohortId, setSelectedCohortId] = useState(WINBACK_COHORTS[0].id);
  const [winbackSlotId, setWinbackSlotId] = useState<number | null>(null);
  const [winbackDiscount, setWinbackDiscount] = useState(20);
  const [winbackCopy, setWinbackCopy] = useState(WINBACK_COHORTS[0].defaultHook);
  const [winbackAiSource, setWinbackAiSource] = useState<string | null>(null);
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
    "Ponto simulado em SP ou clique para ativar seu GPS"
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

  // Reservation -> Check-in -> Feedback 4-stage journey state
  const [activeRec, setActiveRec] = useState<Recommendation | null>(null);
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null);
  const [reservedSpotsByTarget, setReservedSpotsByTarget] = useState<Record<string, number>>({});
  const [activeReservation, setActiveReservation] = useState<ActiveReservation | null>(null);
  const [reservationDate, setReservationDate] = useState<string>(todayISO);
  const [partySize, setPartySize] = useState(2);
  const [phone, setPhone] = useState("");
  const [phoneOptin, setPhoneOptin] = useState(false);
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
    already_submitted?: boolean;
  } | null>(null);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao carregar estado");

      const loadedRestaurants: Restaurant[] = data.restaurants || [];
      const loadedSlots: IdleSlot[] = data.idle_slots || [];
      const loadedPersonas: Persona[] = data.personas || [];

      setMalls(data.malls || []);
      setRestaurants(loadedRestaurants);
      setSlots(loadedSlots);
      setCampaigns(data.campaigns || []);
      setPersonas(loadedPersonas);
      setCheckins(data.checkins || []);
      setFeedbacks(data.feedbacks || []);

      if (loadedRestaurants.length > 0) {
        setSelectedRestId((prev) => {
          const chosenId = prev && loadedRestaurants.some((r) => r.id === prev)
            ? prev
            : loadedRestaurants[0].id;
          const firstSlot = loadedSlots.find((s) => s.restaurant_id === chosenId);
          if (firstSlot) {
            setSelectedSlotId((sPrev) => sPrev ?? firstSlot.id);
            setEventSlotId((sPrev) => sPrev ?? firstSlot.id);
            setWinbackSlotId((sPrev) => sPrev ?? firstSlot.id);
          }
          return chosenId;
        });
      }

      if (loadedPersonas.length > 0) {
        setSelectedPersonaId((prev) => prev || loadedPersonas[0].id);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const liveToday = new Date().toISOString().split("T")[0];
    setTodayISO(liveToday);
    setIdlePromoDate((prev) => prev || liveToday);
    setReservationDate((prev) => prev || liveToday);
    loadState();
  }, [loadState]);

  const currentRest = restaurants.find((r) => r.id === selectedRestId) || restaurants[0];

  // Atualiza o playbook padrão apenas quando a loja ou a sazonalidade muda explicitamente (não sobrescreve após refetch)
  useEffect(() => {
    if (!currentRest) return;
    if (eventCustomizedRef.current) return;
    const pb = generatePartnerPlaybook({
      restaurantName: currentRest.name,
      cuisine: currentRest.cuisine,
      seasonId: eventSeasonId,
      groupSize: eventGroupSize,
    });
    setEventTitle(pb.title);
    setEventDescription(pb.description);
    setEventAiSource(null);
  }, [selectedRestId, eventSeasonId, eventGroupSize, currentRest]);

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
      const cutoff60m = Date.now() - 60 * 60 * 1000;
      const recentCount60m = checkins.filter(
        (ck) =>
          ck.restaurant_id === restId &&
          new Date(ck.created_at).getTime() >= cutoff60m
      ).length;
      return getSalonQueueStatus({
        restaurantId: restId,
        hasActiveCampaign: hasCamp,
        maxIdlePercent: maxIdle,
        recentCheckinsCount60m: recentCount60m,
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

  // Apenas lojas com Comer Fora ativo aparecem no App do Cliente
  const activeRestaurants = restaurants.filter((r) => r.comer_fora_active);
  const activeRestaurantMap = new Map(activeRestaurants.map((r) => [r.id, r]));

  const parsedCampaigns = campaigns.map((c) => ({
    raw: c,
    meta: parseCampaignMeta(c),
    restaurant: restaurants.find((r) => r.id === c.restaurant_id) || null,
  }));

  const partnerPublishedEvents: CalendarEventItem[] = parsedCampaigns
    .filter((item) => item.meta.kind === "event" && item.restaurant && item.restaurant.comer_fora_active)
    .map((item) => {
      const checkinsForCamp = checkins
        .filter((ck) => ck.campaign_id === item.raw.id)
        .reduce((acc, ck) => acc + Number(ck.party_size || 0), 0);
      const localReserved = reservedSpotsByTarget[item.raw.id] || 0;
      const remaining = Math.max(0, item.meta.maxSpots - checkinsForCamp - localReserved);

      return {
        id: item.raw.id,
        dateISO: extractIsoFromLabel(item.meta.dateLabel, "2026-12-19"),
        dateLabel: item.meta.dateLabel,
        seasonId: item.meta.seasonId,
        title: item.meta.cleanTitle,
        restaurantId: item.raw.restaurant_id,
        restaurantName: item.restaurant!.name,
        description: item.raw.description,
        decorHighlight: SEASONS[item.meta.seasonId].defaultDecorTip,
        availableSpots: remaining,
        discountPercent: Number(item.raw.discount_percent),
        isPartnerPublished: true,
      };
    });

  const guardedDefaultEvents: CalendarEventItem[] = DEFAULT_CALENDAR_EVENTS.filter((ev) =>
    activeRestaurantMap.has(ev.restaurantId)
  ).map((ev) => {
    const r = activeRestaurantMap.get(ev.restaurantId);
    const rules = r
      ? {
          cmv_percent: Number(r.cmv_percent),
          min_margin_percent: Number(r.min_margin_percent),
          salon_discount_cap: Number(r.salon_discount_cap),
        }
      : undefined;
    const guarded = applyCalendarGuardrail(ev, rules);
    const localReserved = reservedSpotsByTarget[ev.id] || 0;
    return {
      ...guarded,
      availableSpots: Math.max(0, guarded.availableSpots - localReserved),
    };
  });

  const allCalendarEvents = [...partnerPublishedEvents, ...guardedDefaultEvents];
  const filteredCalendarEvents =
    calendarFilterSeason === "all"
      ? allCalendarEvents
      : allCalendarEvents.filter((ev) => ev.seasonId === calendarFilterSeason);

  const winbackCampaigns = parsedCampaigns.filter(
    (item) =>
      item.meta.kind === "winback" &&
      item.restaurant &&
      item.restaurant.comer_fora_active
  );

  const nearestRestaurants = [...activeRestaurants]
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

  async function handleResetDemo() {
    setResettingDemo(true);
    setError(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao resetar demo");
      setDraftPreview(null);
      setLastCampOutput(null);
      setEventPublishedBanner(null);
      setWinbackPublishedBanner(null);
      setRecommendations([]);
      setActiveRec(null);
      setActiveCardKey(null);
      setActiveReservation(null);
      setReservedSpotsByTarget({});
      setLastCheckin(null);
      setLastFeedback(null);
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao resetar demo");
    } finally {
      setResettingDemo(false);
    }
  }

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

  // Etapa 1: Gerar Prévia com IA (Human-in-the-loop antes de publicar)
  async function handleGenerateCampaignDraft() {
    if (!currentRest) return;
    setGeneratingDraft(true);
    setError(null);
    setLastCampOutput(null);
    try {
      const chosenSlotId = restSlots.some((s) => s.id === selectedSlotId)
        ? selectedSlotId
        : restSlots[0]?.id ?? null;

      const sugRes = await fetch("/api/partner/suggest-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          preferred_slot_id: chosenSlotId,
        }),
      });
      const sug = await sugRes.json();
      if (!sugRes.ok) throw new Error(sug.error || "Erro ao sugerir campanha");

      setLastAiEngineStatus(formatAiSourceLabel(sug.ai_source));

      const approvedForSlider = Math.min(Number(desiredDiscount), effectiveCap);
      const previewDecision: GuardrailDecision = {
        requested: Number(desiredDiscount),
        approved: approvedForSlider,
        applied: Number(desiredDiscount) > effectiveCap,
        reasons:
          Number(desiredDiscount) > effectiveCap
            ? [`Limitado a ${effectiveCap}% pela trava de margem/teto da loja`]
            : [],
      };

      const formattedDate = formatIsoToPtBr(idlePromoDate);
      const baseDescription = String(sug.draft.description || "");
      const descWithDate = formattedDate
        ? `${baseDescription} (Válido em ${formattedDate})`
        : baseDescription;

      setDraftPreview({
        title: sug.draft.title,
        description: descWithDate,
        slot_id: chosenSlotId ?? sug.draft.slot_id,
        rationale: sug.draft.rationale,
        ai_source: sug.ai_source,
        ai_error: sug.ai_error,
        guardrail: previewDecision,
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao gerar prévia da campanha");
    } finally {
      setGeneratingDraft(false);
    }
  }

  // Etapa 2: Parceiro revisa e aprova publicação
  async function handleApproveAndPublishDraft() {
    if (!currentRest || !draftPreview) return;
    setPublishingDraft(true);
    setError(null);
    try {
      const pubRes = await fetch("/api/partner/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          title: draftPreview.title,
          description: draftPreview.description,
          slot_id: draftPreview.slot_id,
          requested_discount: Number(desiredDiscount),
          source: draftPreview.ai_source,
          kind: "idle",
        }),
      });
      const pub = await pubRes.json();
      if (!pubRes.ok) throw new Error(pub.error || "Erro ao publicar campanha");

      setLastCampOutput({
        campaign: pub.campaign,
        guardrail: pub.guardrail,
        rationale: draftPreview.rationale,
        ai_source: draftPreview.ai_source,
      });
      setDraftPreview(null);
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao publicar campanha");
    } finally {
      setPublishingDraft(false);
    }
  }

  async function handleAskGeminiForSeasonalEvent() {
    if (!currentRest) return;
    setGeneratingAiEvent(true);
    setError(null);
    try {
      const chosenSlot = restSlots.find((s) => s.id === eventSlotId) ?? restSlots[0];
      const res = await fetch("/api/partner/suggest-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          preferred_slot_id: chosenSlot?.id ?? null,
          theme_context: `Data comemorativa: ${SEASONS[eventSeasonId].label} (${eventDateLabel}), grupo de ${eventGroupSize} pessoas`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao consultar Gemini");

      setLastAiEngineStatus(formatAiSourceLabel(data.ai_source));
      setEventAiSource(data.ai_source);
      eventCustomizedRef.current = true;

      if (data.ai_error) {
        setError(`Gemini indisponível (${data.ai_error}) — texto gerado pelo fallback determinístico.`);
      }

      if (data.draft) {
        const season = SEASONS[eventSeasonId];
        setEventTitle(`${season.label} • ${data.draft.title}`);
        setEventDescription(
          `${data.draft.description} | Ambientação sugerida: ${season.defaultDecorTip}`
        );
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao gerar sugestão sazonal com Gemini");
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
      const chosenSlotId = restSlots.some((s) => s.id === eventSlotId)
        ? eventSlotId
        : restSlots[0]?.id ?? null;

      const res = await fetch("/api/partner/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          title: eventTitle.trim(),
          description: eventDescription.trim(),
          slot_id: chosenSlotId,
          requested_discount: Number(eventDiscount),
          source: eventAiSource || "ai-seasonal-planner",
          kind: "event",
          season_id: eventSeasonId,
          max_spots: Number(eventGroupSize),
          event_date_label: eventDateLabel.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao publicar evento sazonal");

      const approved = data.guardrail?.approved ?? eventDiscount;
      setEventPublishedBanner(
        `Evento publicado para ${eventDateLabel.trim()} com ${eventGroupSize} lugares e ${approved}% OFF${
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
      const chosenSlot = restSlots.find((s) => s.id === winbackSlotId) ?? restSlots[0];
      const res = await fetch("/api/partner/suggest-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          preferred_slot_id: chosenSlot?.id ?? null,
          winback_segment: cohort.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao consultar Gemini");

      setLastAiEngineStatus(formatAiSourceLabel(data.ai_source));
      setWinbackAiSource(data.ai_source);

      if (data.ai_error) {
        setError(`Gemini indisponível (${data.ai_error}) — copy gerada pelo fallback determinístico.`);
      }

      if (data.draft) {
        setWinbackCopy(
          `Convite especial do ${currentRest.name}: ${data.draft.title} — ${data.draft.description}`
        );
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao gerar copy de reativação");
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
      const chosenSlotId = restSlots.some((s) => s.id === winbackSlotId)
        ? winbackSlotId
        : restSlots[0]?.id ?? null;

      const cleanTitle = `Reativação VIP • ${cohort.type}`;
      const fullDesc = `Simulação de audiência: ${cohort.name} (${cohort.audienceSize} perfis elegíveis) • "${winbackCopy.trim()}"`;

      const res = await fetch("/api/partner/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: currentRest.id,
          title: cleanTitle,
          description: fullDesc,
          slot_id: chosenSlotId,
          requested_discount: Number(winbackDiscount),
          source: winbackAiSource || "ai-winback-crm",
          kind: "winback",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao publicar reativação");

      const approved = data.guardrail?.approved ?? winbackDiscount;
      setWinbackPublishedBanner(
        `Simulação concluída para ${cohort.audienceSize} perfis elegíveis (${approved}% OFF${
          data.guardrail?.applied ? `, ajustado pelo guardrail de ${winbackDiscount}%` : ""
        }) — oferta ativa no App do Cliente!`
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
      setGpsStatusText("GPS indisponível neste navegador — usando polo selecionado em SP.");
      return;
    }
    setGpsLoading(true);
    setGpsStatusText("Solicitando permissão de localização GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const distFromSp = calculateDistanceKm(
          lat,
          lng,
          SP_FALLBACK_HUB.lat,
          SP_FALLBACK_HUB.lng
        );

        if (distFromSp > 50) {
          setRealtimeCoords({ lat: SP_FALLBACK_HUB.lat, lng: SP_FALLBACK_HUB.lng });
          setRealtimeLocationLabel(SP_FALLBACK_HUB.label);
          setGpsStatusText(
            `GPS detectado a ${distFromSp.toFixed(0)} km de SP — ativado fallback automático para Av. Paulista, SP.`
          );
        } else {
          setRealtimeCoords({ lat, lng });
          setRealtimeLocationLabel(`Minha Localização GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
          setGpsStatusText("GPS conectado em tempo real na Grande SP!");
        }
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
    setActiveReservation(null);
    setLastCheckin(null);
    setLastFeedback(null);

    const topNearestSummary = nearestRestaurants
      .slice(0, 4)
      .map(
        (n) =>
          `${n.restaurant.name} (${n.restaurant.cuisine}, a ${n.distanceKm} km em ${n.location.neighborhood})`
      )
      .join("; ");

    const composedPrompt = `[MODO TEMPO REAL • LOCALIZAÇÃO ATUAL: ${realtimeLocationLabel}] ${realtimeIntent}. Restaurantes mais próximos por GPS agora: ${topNearestSummary}. Monte um roteiro prático priorizando proximidade, afinidade e menor fila.`;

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

      // Ranking composto: afinidade IA + proximidade GPS + salão sem fila
      const enriched: Recommendation[] = (data.recommendations || [])
        .map((rec: Recommendation) => {
          const loc = getRestaurantLocation(rec.restaurant.id, rec.restaurant.name);
          const dist = calculateDistanceKm(
            realtimeCoords.lat,
            realtimeCoords.lng,
            loc.lat,
            loc.lng
          );
          const queue = getQueueForRestaurant(rec.restaurant.id);
          const proximityBonus = Math.max(0, 20 - dist * 3);
          const queueBonus = queue.isFree ? 8 : 0;
          const compositeScore = rec.match_score * 0.72 + proximityBonus + queueBonus;

          return {
            ...rec,
            distanceKm: dist,
            _compositeScore: compositeScore,
            reason: `A ${formatTravelEstimate(dist)} de ${realtimeLocationLabel}. ${rec.reason}`,
          };
        })
        .sort(
          (a: Recommendation & { _compositeScore: number }, b: Recommendation & { _compositeScore: number }) =>
            b._compositeScore - a._compositeScore
        );

      setRecommendations(enriched);
      setRecSource(data.ai_source || null);
      setLastAiEngineStatus(formatAiSourceLabel(data.ai_source));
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
    setActiveReservation(null);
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
      setLastAiEngineStatus(formatAiSourceLabel(data.ai_source));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro ao buscar recomendações");
    } finally {
      setRecommending(false);
    }
  }

  function handleSelectCalendarEventForReservation(ev: CalendarEventItem) {
    if (isEventPast(ev.dateISO) || ev.availableSpots <= 0) return;
    setActiveSeason(ev.seasonId);
    const rest =
      activeRestaurants.find((r) => r.id === ev.restaurantId) ||
      activeRestaurants.find((r) => r.name.toLowerCase() === ev.restaurantName.toLowerCase());
    if (!rest) {
      setError("Este restaurante está pausado no Comer Fora no momento.");
      return;
    }

    const isDbCampaign = campaigns.some((c) => c.id === ev.id);
    setActiveCardKey(`cal-${ev.id}`);
    setReservationDate(ev.dateISO >= todayISO ? ev.dateISO : todayISO);
    setPartySize(Math.min(4, Math.max(1, ev.availableSpots)));
    setActiveReservation(null);
    setLastCheckin(null);
    setLastFeedback(null);

    setActiveRec({
      restaurant: rest,
      campaign: isDbCampaign
        ? {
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
          }
        : null,
      calendarEventId: isDbCampaign ? undefined : ev.id,
      orders_30d: 0,
      is_incremental: true,
      customer_discount: ev.discountPercent,
      match_score: 98,
      reason: `Reserva especial (${ev.dateLabel}): ${ev.description}`,
      suggested_dish:
        Array.isArray(rest.menu) && rest.menu[0] ? String(rest.menu[0]) : "Menu Especial",
      requiresReservation: true,
      availableSpots: ev.availableSpots,
    });
  }

  function handleConfirmTableReservation() {
    if (!activeRec) return;
    const targetId = activeRec.campaign?.id || activeRec.calendarEventId || activeRec.restaurant.id;
    const spotsToBook = Math.max(1, Math.min(partySize, activeRec.availableSpots ?? 30));

    setReservedSpotsByTarget((prev) => ({
      ...prev,
      [targetId]: (prev[targetId] || 0) + spotsToBook,
    }));

    setActiveRec((prev) =>
      prev && typeof prev.availableSpots === "number"
        ? { ...prev, availableSpots: Math.max(0, prev.availableSpots - spotsToBook) }
        : prev
    );

    const formattedSelectedDate = formatIsoToPtBr(reservationDate);

    setActiveReservation({
      code: `RES-${Math.floor(100 + Math.random() * 899)}`,
      targetId,
      restaurantId: activeRec.restaurant.id,
      partySize: spotsToBook,
      dateLabel: formattedSelectedDate || activeRec.reason.split(":")[0] || "Reserva Confirmada",
      createdAt: new Date().toISOString(),
    });
  }

  function handleSelectWinbackForCheckin(item: {
    raw: Campaign;
    meta: { cleanTitle: string };
    restaurant: Restaurant;
  }) {
    setActiveCardKey(`wb-${item.raw.id}`);
    setReservationDate(todayISO);
    setActiveReservation(null);
    setLastCheckin(null);
    setLastFeedback(null);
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
  }

  async function handleCheckin() {
    if (!activeRec || !selectedPersonaId) return;
    if (phoneOptin && !previewMaskedPhone(phone)) {
      setError("Preencha um celular válido com DDD (10 ou 11 dígitos) ou desmarque o opt-in LGPD.");
      return;
    }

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
          calendar_event_id: activeRec.calendarEventId ?? null,
          persona_id: selectedPersonaId,
          mode: activeRec.restaurant.checkin_mode,
          party_size: activeReservation ? activeReservation.partySize : partySize,
          phone: phoneOptin ? phone : "",
          phone_optin: phoneOptin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao realizar check-in");

      // Servidor é a fonte única da verdade para o desconto aplicado
      setLastCheckin({
        ...data,
        applied_discount: Number(data.applied_discount ?? 0),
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
    if (!lastCheckin || lastFeedback) return;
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
      if (data.ai_source) {
        setLastAiEngineStatus(formatAiSourceLabel(data.ai_source));
      }
      await loadState();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erro na avaliação");
    } finally {
      setSendingFeedback(false);
    }
  }

  // Métricas alinhadas ao briefing do case iFood
  const totalCheckins = checkins.length;
  const incrementalCount = checkins.filter((c) => c.is_incremental).length;
  const incrementalPct =
    totalCheckins > 0 ? Math.round((incrementalCount / totalCheckins) * 100) : 0;

  const activeSalonsPct =
    restaurants.length > 0
      ? Math.round((activeRestaurants.length / restaurants.length) * 100)
      : 0;

  const slotsWithCampaigns = new Set(
    campaigns.filter((c) => c.status === "active" && c.slot_id !== null).map((c) => c.slot_id)
  );
  const slotFillRatePct =
    slots.length > 0 ? Math.round((slotsWithCampaigns.size / slots.length) * 100) : 0;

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

    const needsReservationFirst = Boolean(activeRec.requiresReservation && !activeReservation);
    const maxAllowedParty = activeRec.requiresReservation
      ? Math.max(1, activeRec.availableSpots ?? 1)
      : 30;
    const maskedPreview = previewMaskedPhone(phone);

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
                {needsReservationFirst
                  ? "Etapa 2/4 • Reserva de Mesa"
                  : !lastCheckin
                    ? "Etapa 3/4 • Check-in no Salão"
                    : "Etapa 4/4 • Pós-Consumo & Giftback"}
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
                  setActiveReservation(null);
                }}
                className="text-xs font-extrabold bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 rounded-full cursor-pointer"
              >
                Fechar
              </button>
            )}
          </div>
        </div>

        {/* Barra de progresso da jornada Descoberta -> Reserva -> Chegada -> Retorno */}
        <div className="px-5 py-2 bg-[#F7F7F8] border-b border-zinc-200 grid grid-cols-4 gap-1 text-[10px] font-extrabold text-center">
          <span className="text-emerald-700">1. Descoberta ✓</span>
          <span className={activeReservation || !activeRec.requiresReservation ? "text-emerald-700" : "text-[#EA1D2C]"}>
            2. Reserva {activeReservation ? "✓" : activeRec.requiresReservation ? "•" : "—"}
          </span>
          <span className={lastCheckin ? "text-emerald-700" : !needsReservationFirst ? "text-[#EA1D2C]" : "text-zinc-400"}>
            3. Check-in {lastCheckin ? "✓" : ""}
          </span>
          <span className={lastFeedback ? "text-emerald-700" : lastCheckin ? "text-[#EA1D2C]" : "text-zinc-400"}>
            4. Giftback {lastFeedback ? "✓" : ""}
          </span>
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

          {needsReservationFirst ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
                  Reserva Antecipada com Bloqueio de Vagas
                </span>
                <p className="text-xs font-bold text-blue-950">
                  Vagas disponíveis neste evento: {activeRec.availableSpots} lugares
                </p>
                <p className="text-[11px] text-blue-800">
                  Ao confirmar a reserva, suas vagas são descontadas em tempo real e seu passe de check-in fica pronto para a chegada no salão.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="client-reservation-date"
                    className="text-xs font-bold text-zinc-700"
                  >
                    Selecione o dia da reserva
                  </label>
                  <span className="text-[10px] font-extrabold uppercase text-[#EA1D2C]">
                    Calendário Ativo
                  </span>
                </div>
                <input
                  id="client-reservation-date"
                  type="date"
                  min={todayISO}
                  value={reservationDate}
                  onChange={(e) => setReservationDate(e.target.value)}
                  className="w-full border border-zinc-200 rounded-xl px-3.5 py-2 text-xs font-extrabold text-zinc-900 bg-white focus:border-[#EA1D2C] outline-none"
                />
                <p className="text-[11px] text-zinc-500">
                  Dia escolhido:{" "}
                  <strong className="text-zinc-800">
                    {new Date(`${reservationDate}T12:00:00`).toLocaleDateString("pt-BR", {
                      weekday: "long",
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-600 mb-1.5">
                  Quantos lugares deseja reservar?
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
                    onClick={() => setPartySize(Math.min(maxAllowedParty, partySize + 1))}
                    className="w-10 h-10 rounded-xl border border-zinc-200 font-extrabold text-lg hover:bg-zinc-50 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmTableReservation}
                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold py-3.5 rounded-2xl text-sm shadow-md transition cursor-pointer"
              >
                Confirmar Reserva • {formatIsoToPtBr(reservationDate)} ({partySize}{" "}
                {partySize === 1 ? "lugar" : "lugares"})
              </button>
            </div>
          ) : !lastCheckin ? (
            <div className="space-y-4">
              {activeReservation && (
                <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-blue-800 block">
                      Reserva Confirmada • {activeReservation.partySize} lugares •{" "}
                      {activeReservation.dateLabel}
                    </span>
                    <span className="text-xs font-bold text-blue-950">
                      Apresente o código ao chegar no salão
                    </span>
                  </div>
                  <span className="font-mono text-xs font-extrabold bg-white px-2.5 py-1 rounded-lg border border-blue-200 text-blue-900">
                    {activeReservation.code}
                  </span>
                </div>
              )}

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

              {!activeReservation && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="client-walkin-date"
                      className="block text-xs font-bold text-zinc-600 mb-1.5"
                    >
                      Dia da visita / reserva
                    </label>
                    <input
                      id="client-walkin-date"
                      type="date"
                      min={todayISO}
                      value={reservationDate}
                      onChange={(e) => setReservationDate(e.target.value)}
                      className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-extrabold text-zinc-900 bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                    />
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
                </div>
              )}

              {/* Consentimento LGPD explícito (desmarcado por padrão) */}
              <div className="p-3.5 rounded-2xl bg-[#F7F7F8] border border-zinc-200 space-y-2.5">
                <label className="flex items-start gap-2.5 text-xs text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={phoneOptin}
                    onChange={(e) => setPhoneOptin(e.target.checked)}
                    className="mt-0.5 accent-[#EA1D2C]"
                  />
                  <span>
                    <strong>Consentimento LGPD (opcional):</strong> Autorizo vincular meu celular mascarado para receber Giftback em R$ após esta visita.
                  </span>
                </label>

                {phoneOptin && (
                  <div className="space-y-1">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(formatBrPhone(e.target.value))}
                      placeholder="(11) 98765-4321"
                      className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-sm bg-white"
                    />
                    <p className="text-[11px] text-zinc-500">
                      {maskedPreview
                        ? `Será salvo como: ${maskedPreview}`
                        : "Digite DDD + número (10 ou 11 dígitos)"}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={handleCheckin}
                disabled={checkingIn}
                className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 rounded-2xl text-sm shadow-md transition cursor-pointer"
              >
                {checkingIn
                  ? "Validando check-in no servidor..."
                  : `Cheguei no Salão • Validar Check-in (${activeRec.customer_discount}% OFF)`}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-emerald-800">
                    Passe Validado pelo Servidor
                  </span>
                  <span className="font-mono text-xs font-extrabold bg-white px-2.5 py-0.5 rounded-lg border border-emerald-200 text-emerald-900">
                    {lastCheckin.code}
                  </span>
                </div>
                <p className="text-sm font-extrabold text-emerald-950">
                  Desconto oficial aplicado: {lastCheckin.applied_discount}% OFF para{" "}
                  {lastCheckin.checkin.party_size} pessoa(s)
                </p>
                <p className="text-[11px] text-emerald-800">
                  Classificação:{" "}
                  <strong>
                    {lastCheckin.is_incremental
                      ? "Cliente Incremental (0 pedidos delivery em 30d)"
                      : `Recorrente (${lastCheckin.orders_30d} pedidos delivery em 30d)`}
                  </strong>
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
                    Sua avaliação libera Giftback automático dentro da margem da loja (1 crédito por check-in).
                  </p>
                </div>

                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      disabled={Boolean(lastFeedback)}
                      onClick={() => setRating(star)}
                      className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer disabled:opacity-60 ${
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
                  disabled={Boolean(lastFeedback)}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Conte como foi o atendimento ou o prato..."
                  className="w-full border border-zinc-200 rounded-2xl px-3.5 py-2.5 text-xs bg-[#F7F7F8] focus:bg-white outline-none disabled:opacity-60"
                />

                {!lastFeedback ? (
                  <button
                    onClick={handleFeedback}
                    disabled={sendingFeedback}
                    className="w-full bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white font-extrabold py-3 rounded-2xl text-xs transition cursor-pointer"
                  >
                    {sendingFeedback
                      ? "Calculando Giftback..."
                      : "Enviar Avaliação e Desbloquear Giftback"}
                  </button>
                ) : (
                  <div className="w-full bg-emerald-100 text-emerald-900 font-extrabold py-2.5 rounded-2xl text-xs text-center border border-emerald-200">
                    Avaliação registrada • Giftback creditado (envio único)
                  </div>
                )}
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
      <SeasonalAtmosphere seasonId={activeSeason} />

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
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {lastAiEngineStatus}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resettingDemo}
              title="Limpar testes da sessão e restaurar dados iniciais"
              className="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-200 transition cursor-pointer disabled:opacity-50"
            >
              {resettingDemo ? "Resetando..." : "Resetar Demo"}
            </button>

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
                    <span>iFood para Restaurantes • {restaurants.length} Lojas de Exemplo em SP</span>
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    Atraia novos públicos, lote datas comemorativas e resgate clientes inativos
                  </h1>
                  <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                    A IA cria ofertas para janelas ociosas, datas comemorativas e reativação CRM — com revisão humana antes de publicar e trava determinística protegendo CMV e margem mínima.
                  </p>
                </div>

                <LargeStickerCard
                  src="/sticker-parceiro.gif"
                  alt="Sticker Parceiro iFood"
                  caption="Parceiro iFood"
                />
              </div>
            </section>

            {/* KPI Strip (Alinhada aos KPIs do briefing iFood) */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">Preenchimento de Janelas (Rede)</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-[#EA1D2C]">{slotFillRatePct}%</span>
                  <span className="text-[11px] font-bold text-red-700 bg-[#FFF0F1] px-2.5 py-0.5 rounded-full">
                    {slotsWithCampaigns.size}/{slots.length} janelas
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">Salões Ativos no Comer Fora</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-zinc-900">{activeSalonsPct}%</span>
                  <span className="text-[11px] font-bold text-zinc-600 bg-zinc-100 px-2.5 py-0.5 rounded-full">
                    {activeRestaurants.length}/{restaurants.length} lojas
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">Demanda Incremental (Proxy 30d)</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-[#00A268]">{incrementalPct}%</span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    {incrementalCount}/{totalCheckins} check-ins
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-[#E5E5E8] shadow-sm">
                <p className="text-xs font-bold text-zinc-500">
                  Teto Seguro ({currentRest?.name?.split(" ")[0] ?? "Loja"})
                </p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-zinc-900">{effectiveCap}%</span>
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                    100% conformidade
                  </span>
                </div>
              </div>
            </section>

            {/* Storefront Selector */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-600">
                  Lojas Integradas ({restaurants.length} endereços de exemplo em São Paulo)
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
                        setEventSlotId(first ? first.id : null);
                        setWinbackSlotId(first ? first.id : null);
                        eventCustomizedRef.current = false;
                        setDraftPreview(null);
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
                              : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {r.comer_fora_active ? r.checkin_mode : "Pausado"}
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
                1. Operação, Kit QR & Horários Ociosos
              </button>
              <button
                onClick={() => setPartnerSubTab("events")}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                  partnerSubTab === "events"
                    ? "bg-[#EA1D2C] text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <span>2. Datas Comemorativas, Decoração & Grupos</span>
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
                              {currentRest.comer_fora_active ? "Ativo no Comer Fora" : "Pausado (Oculto no App)"}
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

                          {/* Kit de Divulgação no Salão (resolve o dado de que apenas 20% divulgam o Comer Fora) */}
                          <div className="p-4 rounded-2xl bg-[#111114] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">
                                Kit de Divulgação no Salão • Adoção Comer Fora
                              </span>
                              <p className="text-sm font-extrabold">
                                Display de Mesa & Cartaz Pronto ({currentRest.name})
                              </p>
                              <p className="text-xs text-zinc-300">
                                &ldquo;Peça ou faça check-in pelo iFood Comer Fora e ganhe até{" "}
                                <strong>{effectiveCap}% OFF</strong> + Giftback na próxima visita.&rdquo;
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <RealisticQrCode />
                              <button
                                type="button"
                                onClick={() => window.print()}
                                className="bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl border border-white/15 transition cursor-pointer"
                              >
                                Imprimir Cartaz
                              </button>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}

                    {/* Idle Slot AI Generator with Human-in-the-loop Preview */}
                    <section className="bg-white p-6 rounded-3xl border border-[#E5E5E8] shadow-sm space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                            Gemini AI + Revisão Humana + Trava Determinística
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-zinc-200/80">
                          <div>
                            <label
                              htmlFor="partner-idle-date"
                              className="block text-xs font-bold text-zinc-700 mb-1"
                            >
                              2. Dia da Promoção no Calendário:
                            </label>
                            <input
                              id="partner-idle-date"
                              type="date"
                              min={todayISO}
                              value={idlePromoDate}
                              onChange={(e) => setIdlePromoDate(e.target.value)}
                              className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-extrabold text-zinc-900 bg-white focus:border-[#EA1D2C] outline-none"
                            />
                          </div>
                          <div className="flex flex-col justify-end">
                            <p className="text-[11px] text-zinc-500 bg-white px-3 py-2 rounded-xl border border-zinc-200">
                              Vigência:{" "}
                              <strong className="text-zinc-800">
                                {formatIsoToPtBr(idlePromoDate)}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-bold text-zinc-700">
                            3. Desconto Desejado para testar o Guardrail:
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
                        onClick={handleGenerateCampaignDraft}
                        disabled={generatingDraft || !currentRest}
                        className="w-full bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-md transition cursor-pointer"
                      >
                        {generatingDraft
                          ? "Gemini gerando prévia e simulando Guardrail..."
                          : "1º Passo: Gerar Prévia com IA para Revisão"}
                      </button>

                      {/* Etapa de Revisão e Aprovação pelo Parceiro (Human-in-the-loop) */}
                      {draftPreview && (
                        <div className="p-5 rounded-2xl border-2 border-[#EA1D2C] bg-[#FFF0F1]/40 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA1D2C]">
                              Pré-Visualização & Aprovação do Parceiro
                            </span>
                            <span className="text-[11px] font-bold bg-white px-2.5 py-0.5 rounded-full border border-zinc-200 text-zinc-800">
                              {formatAiSourceLabel(draftPreview.ai_source)}
                            </span>
                          </div>

                          {draftPreview.ai_error && (
                            <p className="text-[11px] font-semibold text-amber-800 bg-amber-100 px-3 py-2 rounded-xl">
                              Aviso IA: {draftPreview.ai_error} (usando fallback determinístico)
                            </p>
                          )}

                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white p-3 rounded-xl border border-zinc-200">
                              <span className="text-[11px] text-zinc-500 block">Solicitado</span>
                              <strong
                                className={`text-lg font-extrabold ${
                                  willTriggerGuardrail ? "text-zinc-400 line-through" : "text-zinc-900"
                                }`}
                              >
                                {desiredDiscount}%
                              </strong>
                            </div>
                            <div className="bg-white p-3 rounded-xl border border-emerald-300">
                              <span className="text-[11px] text-emerald-700 font-bold block">
                                Aprovado pelo Guardrail
                              </span>
                              <strong className="text-lg font-extrabold text-emerald-600">
                                {Math.min(desiredDiscount, effectiveCap)}% OFF
                              </strong>
                            </div>
                          </div>

                          <div className="space-y-2.5">
                            <div>
                              <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                                Título da Oferta (editável pelo parceiro)
                              </label>
                              <input
                                type="text"
                                value={draftPreview.title}
                                onChange={(e) =>
                                  setDraftPreview({ ...draftPreview, title: e.target.value })
                                }
                                className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-bold bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                                Descrição (editável pelo parceiro)
                              </label>
                              <textarea
                                rows={2}
                                value={draftPreview.description}
                                onChange={(e) =>
                                  setDraftPreview({ ...draftPreview, description: e.target.value })
                                }
                                className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs bg-white"
                              />
                            </div>
                          </div>

                          <p className="text-xs text-zinc-600 bg-white p-2.5 rounded-xl border border-zinc-200">
                            <strong>Racional:</strong> {draftPreview.rationale}
                          </p>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={handleApproveAndPublishDraft}
                              disabled={publishingDraft}
                              className="flex-1 bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3 px-4 rounded-xl text-xs shadow-md transition cursor-pointer"
                            >
                              {publishingDraft
                                ? "Publicando no banco..."
                                : `2º Passo: Aprovar e Publicar (${Math.min(desiredDiscount, effectiveCap)}% OFF)`}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDraftPreview(null)}
                              className="px-4 py-3 rounded-xl text-xs font-bold bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 cursor-pointer"
                            >
                              Descartar
                            </button>
                          </div>
                        </div>
                      )}

                      {lastCampOutput && (
                        <div className="p-5 rounded-2xl border-2 border-amber-300 bg-amber-50/80 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                              Campanha Publicada • Auditoria do Guardrail
                            </span>
                            <span className="text-[11px] font-bold bg-white px-2.5 py-0.5 rounded-full border border-amber-200 text-zinc-700">
                              {formatAiSourceLabel(lastCampOutput.ai_source)}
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
                                      Evento ({meta.maxSpots} vagas)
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
                          Selecione o dia no calendário, vincule a uma janela ociosa, defina vagas reais (2 a 80 lugares) e publique no App do Cliente.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <button
                          type="button"
                          onClick={handleAskGeminiForSeasonalEvent}
                          disabled={generatingAiEvent}
                          className="text-xs font-extrabold bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-xl transition cursor-pointer"
                        >
                          {generatingAiEvent ? "Consultando Gemini..." : "Refinar Ideia com Gemini"}
                        </button>
                        {eventAiSource && (
                          <span className="text-[10px] font-bold text-zinc-500">
                            {formatAiSourceLabel(eventAiSource)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-600 mb-2">
                        1. Escolha a Data Comemorativa ou Sazonalidade:
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {SEASON_LIST.map((sId) => {
                          const s = SEASONS[sId];
                          const selected = eventSeasonId === sId;
                          return (
                            <button
                              key={sId}
                              type="button"
                              onClick={() => {
                                eventCustomizedRef.current = false;
                                setEventSeasonId(sId);
                                setEventDateLabel(
                                  `${formatIsoToPtBr(eventDateISO)} • ${s.label}`
                                );
                              }}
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
                        })}
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F7F7F8] border border-zinc-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-zinc-900">
                          Sugestão de Decoração & Experiência no Salão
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
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label
                          htmlFor="partner-event-date"
                          className="block text-xs font-bold text-zinc-600 mb-1"
                        >
                          Dia no Calendário
                        </label>
                        <input
                          id="partner-event-date"
                          type="date"
                          min={todayISO}
                          value={eventDateISO}
                          onChange={(e) => {
                            const nextIso = e.target.value;
                            setEventDateISO(nextIso);
                            if (nextIso) {
                              const [y, m, d] = nextIso.split("-");
                              setEventDateLabel(
                                `${d}/${m}/${y} • ${SEASONS[eventSeasonId].label}`
                              );
                            }
                          }}
                          className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-extrabold text-zinc-900 bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Janela Ociosa Vinculada
                        </label>
                        <select
                          value={eventSlotId ?? ""}
                          onChange={(e) => setEventSlotId(Number(e.target.value))}
                          className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold bg-[#F7F7F8]"
                        >
                          {restSlots.map((s) => (
                            <option key={s.id} value={s.id}>
                              {DIAS_SEMANA[Number(s.weekday)]} ({s.start_hour}h–{s.end_hour}h)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Vagas Reais (2–80)
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={80}
                          value={eventGroupSize}
                          onChange={(e) => {
                            eventCustomizedRef.current = false;
                            setEventGroupSize(Math.min(80, Math.max(2, Number(e.target.value))));
                          }}
                          className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold bg-[#F7F7F8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Benefício (Teto {effectiveCap}%)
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

                    <div>
                      <label className="block text-xs font-bold text-zinc-600 mb-1">
                        Rótulo de Exibição da Data & Horário
                      </label>
                      <input
                        type="text"
                        value={eventDateLabel}
                        onChange={(e) => setEventDateLabel(e.target.value)}
                        className="w-full border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold bg-[#F7F7F8]"
                      />
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Título do Evento (revise antes de publicar)
                        </label>
                        <input
                          type="text"
                          value={eventTitle}
                          onChange={(e) => {
                            eventCustomizedRef.current = true;
                            setEventTitle(e.target.value);
                          }}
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
                          onChange={(e) => {
                            eventCustomizedRef.current = true;
                            setEventDescription(e.target.value);
                          }}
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
                        : `Aprovar e Publicar Evento (${eventGroupSize} vagas)`}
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
                            setCalendarFilterSeason(eventSeasonId);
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
                          Simulação de segmentação CRM: selecione o público elegível, gere o convite com Gemini e publique no App do Cliente com margem protegida.
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <button
                          type="button"
                          onClick={handleAskGeminiForWinback}
                          disabled={generatingAiWinback}
                          className="text-xs font-extrabold bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-xl transition cursor-pointer"
                        >
                          {generatingAiWinback ? "Gerando copy..." : "Gerar Mensagem com Gemini"}
                        </button>
                        {winbackAiSource && (
                          <span className="text-[10px] font-bold text-zinc-500">
                            {formatAiSourceLabel(winbackAiSource)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <label className="block text-xs font-bold text-zinc-600">
                        1. Selecione o segmento simulado na base CRM:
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
                              setWinbackAiSource(null);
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
                                {cohort.audienceSize} perfis (simulação)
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

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          2. Mensagem de Resgate (revise antes de publicar):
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
                          Janela Ociosa
                        </label>
                        <select
                          value={winbackSlotId ?? ""}
                          onChange={(e) => setWinbackSlotId(Number(e.target.value))}
                          className="w-full border border-zinc-200 rounded-2xl px-3 py-2.5 text-xs font-bold bg-[#F7F7F8]"
                        >
                          {restSlots.map((s) => (
                            <option key={s.id} value={s.id}>
                              {DIAS_SEMANA[Number(s.weekday)]} ({s.start_hour}h)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-zinc-600 mb-1">
                          Incentivo (Teto {effectiveCap}%)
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
                        ? "Publicando oferta VIP..."
                        : `Simular Envio (${currentCohort.audienceSize} perfis) e Publicar no App`}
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
                    <h3 className="text-sm font-extrabold text-zinc-900">Check-ins da Rede</h3>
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
                              {ck.phone_masked ? `LGPD: ${ck.phone_masked}` : "Sem opt-in celular"}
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
                            {fb.sentiment} ({formatAiSourceLabel(fb.source)})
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
                    <span>iFood Comer Fora • {currentSeasonTheme.badge}</span>
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    {getHeroHeadline(activeSeason)}
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                    Descubra restaurantes ativos perto de você, reserve sua mesa em eventos temáticos ou faça check-in no salão com benefício validado pelo servidor.
                  </p>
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
                          Geolocalização + Afinidade IA + Lotação ao Vivo
                        </span>
                        <h2 className="text-xl font-extrabold text-zinc-900 mt-0.5">
                          Modo Tempo Real: Onde você está agora?
                        </h2>
                        <p className="text-xs text-zinc-500 mt-1">
                          Exibe apenas os {activeRestaurants.length} restaurantes com Comer Fora ativo. Se seu GPS estiver fora de SP (mais de 50 km), usamos o polo Av. Paulista automaticamente.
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
                          Atalhos de Polos em São Paulo:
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
                        Radar ao vivo ao redor de {realtimeLocationLabel} ({activeRestaurants.length} lojas ativas)
                      </span>
                      {nearestRestaurants.length === 0 ? (
                        <p className="text-xs text-zinc-500">
                          Nenhuma loja ativa no Comer Fora no momento.
                        </p>
                      ) : (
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
                      )}
                    </div>

                    <button
                      onClick={handleRealtimeSearch}
                      disabled={recommending}
                      className="w-full bg-[#EA1D2C] hover:bg-[#C81422] disabled:opacity-50 text-white font-extrabold py-3.5 px-6 rounded-2xl text-sm shadow-md transition cursor-pointer"
                    >
                      {recommending
                        ? "Gemini analisando localização, afinidade e lotação..."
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
                        placeholder="Ex: Quero um almoço rápido perto do trabalho, um jantar romântico ou dia das crianças..."
                        className="w-full border border-zinc-200 rounded-2xl px-4 py-3 text-sm bg-[#F7F7F8] focus:bg-white focus:border-[#EA1D2C] outline-none"
                      />
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        {[
                          "Almoço executivo rápido entre reuniões",
                          "Passeio de Dia das Crianças em família",
                          "Confraternização de fim de ano com a equipe",
                          "Jantar especial a dois hoje à noite",
                          "Almoço de Páscoa ou Dia das Mães",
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
                          <span className="text-[11px] font-bold text-zinc-600 bg-white px-2.5 py-0.5 rounded-full border border-zinc-200">
                            {formatAiSourceLabel(recSource)}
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
                                      setReservationDate(todayISO);
                                      setActiveReservation(null);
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
                            Agenda Sazonal & Reservas Especiais (100% Guardrail)
                          </span>
                          <h2 className="text-lg font-extrabold text-zinc-900">
                            Calendário de Datas Comemorativas
                          </h2>
                        </div>
                        <span className="text-xs text-zinc-500">
                          Datas vencidas são bloqueadas automaticamente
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
                        {SEASON_LIST.map((sId) => (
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
                            {SEASONS[sId].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredCalendarEvents.map((ev) => {
                      const seasonCfg = SEASONS[ev.seasonId];
                      const loc = getRestaurantLocation(ev.restaurantId, ev.restaurantName);
                      const isCardActive = activeCardKey === `cal-${ev.id}`;
                      const expired = isEventPast(ev.dateISO);
                      const soldOut = ev.availableSpots <= 0;
                      const unavailable = expired || soldOut;

                      return (
                        <div key={ev.id} className="space-y-2">
                          <div
                            className={`bg-white rounded-3xl border border-[#E5E5E8] shadow-sm overflow-hidden ${
                              unavailable ? "opacity-70" : ""
                            }`}
                          >
                            <div className="px-5 py-3 bg-[#111114] text-white flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
                              <div className="flex items-center gap-2 text-xs font-extrabold">
                                <span>{ev.dateLabel}</span>
                                {ev.isPartnerPublished && (
                                  <span className="bg-[#EA1D2C] text-white text-[10px] px-2 py-0.5 rounded-full">
                                    Publicado pelo Parceiro
                                  </span>
                                )}
                                {expired && (
                                  <span className="bg-zinc-700 text-zinc-200 text-[10px] px-2 py-0.5 rounded-full">
                                    Encerrado
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-extrabold bg-white/15 px-3 py-0.5 rounded-full">
                                {expired
                                  ? "Data passada"
                                  : `${ev.availableSpots} vagas • ${ev.discountPercent}% OFF`}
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
                                <span className="text-xs font-bold text-zinc-500">
                                  Tema: {seasonCfg.label}
                                </span>
                                <button
                                  type="button"
                                  disabled={unavailable}
                                  onClick={() => handleSelectCalendarEventForReservation(ev)}
                                  className="bg-[#EA1D2C] hover:bg-[#C81422] disabled:bg-zinc-300 disabled:text-zinc-500 text-white text-xs font-extrabold px-5 py-2.5 rounded-2xl shadow-sm transition cursor-pointer disabled:cursor-not-allowed"
                                >
                                  {expired
                                    ? "Evento Encerrado"
                                    : soldOut
                                      ? "Vagas Esgotadas"
                                      : "Reservar Mesa (Etapa 2/4)"}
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
                        Convites Exclusivos dos Restaurantes Ativos
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1">
                        Campanhas de reativação criadas pelos parceiros ativos refletem aqui em tempo real.
                      </p>
                    </div>

                    {winbackCampaigns.length === 0 ? (
                      <div className="bg-white p-8 rounded-3xl border border-[#E5E5E8] text-center space-y-3">
                        <p className="text-sm font-extrabold text-zinc-900">
                          Nenhum convite de reativação ativo no momento
                        </p>
                        <p className="text-xs text-zinc-500 max-w-md mx-auto">
                          Vá em <strong>Portal do Parceiro → Reativação & Leads (Win-back)</strong>, simule um disparo para clientes inativos e ele aparecerá aqui automaticamente.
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
                      Jornada Completa do Cliente
                    </span>
                    <h3 className="text-base font-extrabold text-zinc-900">
                      Descoberta → Reserva → Chegada → Retorno
                    </h3>
                    <ol className="text-xs text-zinc-600 space-y-2.5 list-decimal list-inside leading-relaxed">
                      <li>
                        <strong>Modo Tempo Real (Perto de Mim):</strong> Apenas lojas com Comer Fora ativo aparecem, ranqueadas por afinidade IA, distância e fila ao vivo.
                      </li>
                      <li>
                        <strong>Calendário & Datas Especiais:</strong> Reserve lugares em datas futuras (datas vencidas ficam bloqueadas) e acompanhe a baixa de vagas em tempo real.
                      </li>
                      <li>
                        <strong>Check-in Auditado no Servidor:</strong> O backend valida o teto de margem e a política anticanibalização antes de emitir o passe.
                      </li>
                      <li>
                        <strong>Pós-Consumo & Giftback:</strong> Avaliação única libera Giftback em R$ dentro da margem segura.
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
