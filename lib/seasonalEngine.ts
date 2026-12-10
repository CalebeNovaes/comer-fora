import { approveDiscount, type Rules } from "./guardrails";

export type SeasonId =
  | "default"
  | "dezembro"
  | "criancas"
  | "pascoa"
  | "maes"
  | "namorados"
  | "junina"
  | "pais"
  | "carnaval"
  | "halloween";

export type SeasonConfig = {
  id: SeasonId;
  label: string;
  monthLabel: string;
  badge: string;
  heroGradient: string;
  accentHex: string;
  defaultDecorTip: string;
};

export const SEASONS: Record<SeasonId, SeasonConfig> = {
  default: {
    id: "default",
    label: "Dia a dia",
    monthLabel: "Todas as Datas",
    badge: "Experiência Padrão",
    heroGradient: "from-[#EA1D2C] via-[#C81422] to-[#8F0D17]",
    accentHex: "#EA1D2C",
    defaultDecorTip: "Iluminação acolhedora e cardápio executivo do dia.",
  },
  dezembro: {
    id: "dezembro",
    label: "Natal & Confraternizações",
    monthLabel: "Dezembro 2026",
    badge: "Especial Fim de Ano",
    heroGradient: "from-[#0F2942] via-[#1E3A5F] to-[#991B1B]",
    accentHex: "#DC2626",
    defaultDecorTip: "Mesa posta natalina, luzes quentes e menu fechado para confraternizações.",
  },
  criancas: {
    id: "criancas",
    label: "Dia das Crianças",
    monthLabel: "Outubro",
    badge: "Especial Dia das Crianças",
    heroGradient: "from-[#0284C7] via-[#7C3AED] to-[#F59E0B]",
    accentHex: "#0284C7",
    defaultDecorTip: "Espaço kids, balões coloridos na mesa, jogo americano para colorir e sobremesa infantil cortesia.",
  },
  pascoa: {
    id: "pascoa",
    label: "Páscoa em Família",
    monthLabel: "Março / Abril",
    badge: "Especial de Páscoa",
    heroGradient: "from-[#581C87] via-[#7E22CE] to-[#B45309]",
    accentHex: "#7E22CE",
    defaultDecorTip: "Almoço de domingo em família com trufas artesanais de boas-vindas e menu de pescados.",
  },
  maes: {
    id: "maes",
    label: "Dia das Mães em Família",
    monthLabel: "Maio",
    badge: "Especial Dia das Mães",
    heroGradient: "from-[#881337] via-[#BE123C] to-[#E11D48]",
    accentHex: "#E11D48",
    defaultDecorTip: "Rosas vermelhas na recepção, foto impressa da família e sobremesa cortesia para as mães.",
  },
  namorados: {
    id: "namorados",
    label: "Dia dos Namorados",
    monthLabel: "Junho",
    badge: "Noite Romântica",
    heroGradient: "from-[#4C0519] via-[#9F1239] to-[#BE123C]",
    accentHex: "#FB7185",
    defaultDecorTip: "Luz de velas, mesa reservada para dois e taça de espumante de boas-vindas.",
  },
  junina: {
    id: "junina",
    label: "Festa Junina & Arraiá",
    monthLabel: "Junho / Julho",
    badge: "Especial Arraiá",
    heroGradient: "from-[#B45309] via-[#D97706] to-[#15803D]",
    accentHex: "#D97706",
    defaultDecorTip: "Bandeirinhas coloridas no salão, quentão sem álcool e sobremesas típicas de milho e paçoca.",
  },
  pais: {
    id: "pais",
    label: "Dia dos Pais",
    monthLabel: "Agosto",
    badge: "Especial Dia dos Pais",
    heroGradient: "from-[#18181B] via-[#27272A] to-[#92400E]",
    accentHex: "#D97706",
    defaultDecorTip: "Menu especial na brasa, chope artesanal de boas-vindas e mesa ampla para toda a família.",
  },
  carnaval: {
    id: "carnaval",
    label: "Carnaval & Esquenta",
    monthLabel: "Fevereiro",
    badge: "Especial Carnaval",
    heroGradient: "from-[#6D28D9] via-[#DB2777] to-[#EA580C]",
    accentHex: "#F59E0B",
    defaultDecorTip: "Drinks tropicais refrescantes, combo pós-bloco e atendimento expresso no salão.",
  },
  halloween: {
    id: "halloween",
    label: "Halloween Temático",
    monthLabel: "Outubro",
    badge: "Noite de Halloween",
    heroGradient: "from-[#18181B] via-[#3B0764] to-[#C2410C]",
    accentHex: "#EA580C",
    defaultDecorTip: "Iluminação cênica roxa e laranja, drinks com gelo seco e sobremesas temáticas.",
  },
};

export const SEASON_LIST: SeasonId[] = [
  "dezembro",
  "carnaval",
  "pascoa",
  "maes",
  "namorados",
  "junina",
  "pais",
  "criancas",
  "halloween",
];

export type CalendarEventItem = {
  id: string;
  dateISO: string;
  dateLabel: string;
  seasonId: SeasonId;
  title: string;
  restaurantId: string;
  restaurantName: string;
  description: string;
  decorHighlight: string;
  availableSpots: number;
  discountPercent: number;
  isPartnerPublished?: boolean;
};

// Todos os descontos respeitam 100% o teto de margem de cada loja (ex.: Burger do Fogo <= 20%, Bistrô do Sol <= 20%)
export const DEFAULT_CALENDAR_EVENTS: CalendarEventItem[] = [
  {
    id: "ev-natal-forno",
    dateISO: "2026-12-18",
    dateLabel: "18 Dez 2026 • Sexta (20h00)",
    seasonId: "dezembro",
    title: "Confraternização de Fim de Ano & Amigo Secreto",
    restaurantId: "rest-forno",
    restaurantName: "Forno & Brasa",
    description:
      "Menu completo na brasa com entradas compartilhadas, cortes nobres e sobremesa natalina para equipes e amigos.",
    decorHighlight: "Árvore iluminada na entrada, trilho de mesa natalino e brindes personalizados.",
    availableSpots: 24,
    discountPercent: 20,
  },
  {
    id: "ev-natal-bistro",
    dateISO: "2026-12-22",
    dateLabel: "22 Dez 2026 • Terça (19h30)",
    seasonId: "dezembro",
    title: "Encontro de Natal & Menu Degustação da Equipe",
    restaurantId: "rest-bistro",
    restaurantName: "Bistrô do Sol",
    description:
      "Menu fechado em 3 tempos com entrada compartilhada, prato autoral e sobremesa festiva para grupos.",
    decorHighlight: "Iluminação quente de fim de ano e mesa reservada para confraternização.",
    availableSpots: 18,
    discountPercent: 20,
  },
  {
    id: "ev-carnaval-burger",
    dateISO: "2027-02-06",
    dateLabel: "06 Fev 2027 • Sábado de Carnaval (13h00–22h00)",
    seasonId: "carnaval",
    title: "Recarga Pós-Bloco: Double Smash + Soda Italiana",
    restaurantId: "rest-burger",
    restaurantName: "Burger do Fogo",
    description:
      "Atendimento expresso no salão com ar-condicionado, água gelada grátis e combo energético pós-folia.",
    decorHighlight: "Playlist de marchinhas e axé com decoração tropical vibrante.",
    availableSpots: 35,
    discountPercent: 20, // Respeita o teto de 20% do Burger do Fogo
  },
  {
    id: "ev-pascoa-cantina",
    dateISO: "2027-03-28",
    dateLabel: "28 Mar 2027 • Domingo de Páscoa (12h00–16h00)",
    seasonId: "pascoa",
    title: "Almoço de Páscoa: Ravioli de Bacalhau & Cascata de Chocolate",
    restaurantId: "rest-cantina",
    restaurantName: "Cantina da Lia",
    description:
      "Menu especial de Páscoa para reunir a família com massas artesanais, pescados frescos e ovo recheado de sobremesa.",
    decorHighlight: "Arranjos rústicos de Páscoa e mini ovos artesanais de cortesia na saída.",
    availableSpots: 20,
    discountPercent: 18,
  },
  {
    id: "ev-maes-bistro",
    dateISO: "2027-05-09",
    dateLabel: "09 Mai 2027 • Domingo • Dia das Mães",
    seasonId: "maes",
    title: "Almoço de Dia das Mães com Menu Autoral & Rosas",
    restaurantId: "rest-bistro",
    restaurantName: "Bistrô do Sol",
    description:
      "Pratos brasileiros contemporâneos servidos com entrada compartilhada e sobremesa especial para todas as mães.",
    decorHighlight: "Botão de rosa vermelha em cada lugar e retrato instantâneo da família.",
    availableSpots: 22,
    discountPercent: 20,
  },
  {
    id: "ev-namorados-sushi",
    dateISO: "2027-06-12",
    dateLabel: "12 Jun 2027 • Sábado • Dia dos Namorados (20h00)",
    seasonId: "namorados",
    title: "Omakase a Dois à Luz de Velas",
    restaurantId: "rest-sushi",
    restaurantName: "Sushi Kai",
    description:
      "Sequência degustação de 14 tempos para casais com combinados especiais do sushiman e sobremesa de matcha.",
    decorHighlight: "Iluminação intimista, pétalas na mesa e welcome drink sem álcool.",
    availableSpots: 12,
    discountPercent: 18,
  },
  {
    id: "ev-junina-bistro",
    dateISO: "2027-06-24",
    dateLabel: "24 Jun 2027 • Quinta • Arraiá Gastronômico (18h30)",
    seasonId: "junina",
    title: "Arraiá do Bistrô: Baião Cremoso, Milho na Brasa & Curau",
    restaurantId: "rest-bistro",
    restaurantName: "Bistrô do Sol",
    description:
      "Releitura gourmet dos clássicos de São João com música acústica e festival de doces juninos.",
    decorHighlight: "Salão decorado com bandeirinhas coloridas, chapéus de palha e correio elegante.",
    availableSpots: 28,
    discountPercent: 20, // Respeita o teto de 20% do Bistrô do Sol
  },
  {
    id: "ev-pais-forno",
    dateISO: "2027-08-08",
    dateLabel: "08 Ago 2027 • Domingo • Dia dos Pais (12h00)",
    seasonId: "pais",
    title: "Festival Parrilla de Dia dos Pais + Chope Cortesia",
    restaurantId: "rest-forno",
    restaurantName: "Forno & Brasa",
    description:
      "Tábua especial de ancho, chorizo e costela defumada por 8 horas com acompanhamentos à vontade.",
    decorHighlight: "Kit tempero seco artesanal de presente para os pais.",
    availableSpots: 25,
    discountPercent: 20,
  },
  {
    id: "ev-halloween-sushi",
    dateISO: "2027-10-31",
    dateLabel: "31 Out 2027 • Domingo • Noite de Halloween (19h30)",
    seasonId: "halloween",
    title: "Noite Sombria: Uramaki Black & Drinks com Gelo Seco",
    restaurantId: "rest-sushi",
    restaurantName: "Sushi Kai",
    description:
      "Rolls especiais com arroz negro, salmão maçaricado e coquetéis autorais fumegantes.",
    decorHighlight: "Teias cênicas, lanternas de abóbora e iluminação roxa e laranja.",
    availableSpots: 16,
    discountPercent: 20,
  },
  {
    id: "ev-criancas-burger-2026",
    dateISO: "2026-10-12",
    dateLabel: "12 Out 2026 • Segunda • Dia das Crianças",
    seasonId: "criancas",
    title: "Festival Kids: Mini Smash + Milkshake & Oficina de Colorir",
    restaurantId: "rest-burger",
    restaurantName: "Burger do Fogo",
    description:
      "Combo infantil com mini burger artesanal, batata sorrisinho, milkshake e kit de desenho na mesa.",
    decorHighlight: "Balões coloridos nas cadeiras, balcão de algodão-doce e monitoria recreativa.",
    availableSpots: 0,
    discountPercent: 20, // Respeita o teto de 20% do Burger do Fogo
  },
];

export function isEventPast(dateISO: string, referenceDate = new Date()): boolean {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return false;
  const todayISO = referenceDate.toISOString().slice(0, 10);
  return dateISO < todayISO;
}

export function applyCalendarGuardrail(
  event: CalendarEventItem,
  rules?: Rules
): CalendarEventItem {
  if (!rules) return event;
  const decision = approveDiscount(event.discountPercent, rules);
  return {
    ...event,
    discountPercent: decision.approved,
  };
}

export type WinbackCohort = {
  id: string;
  name: string;
  type: string;
  audienceSize: number;
  recommendedChannel: string;
  defaultHook: string;
};

export const WINBACK_COHORTS: WinbackCohort[] = [
  {
    id: "wb-inativos-45d",
    name: "Clientes do Delivery sem pedir há +45 dias",
    type: "Reativação Presencial",
    audienceSize: 340,
    recommendedChannel: "Simulação CRM (Push iFood + WhatsApp Opt-in)",
    defaultHook:
      "Sentimos sua falta! Venha conhecer nosso salão esta semana com benefício exclusivo na mesa.",
  },
  {
    id: "wb-vizinhos-1km",
    name: "Leads corporativos e moradores a até 1,5 km",
    type: "Descoberta Local",
    audienceSize: 520,
    recommendedChannel: "Simulação Geofencing Comer Fora",
    defaultHook:
      "Você está pertinho da nossa loja! Garanta seu passe no salão sem fila e ganhe Giftback.",
  },
  {
    id: "wb-vip-salao",
    name: "Clientes que avaliaram 5★ nos últimos 90 dias",
    type: "Fidelidade VIP",
    audienceSize: 115,
    recommendedChannel: "Simulação Clube VIP Comer Fora",
    defaultHook:
      "Como cliente VIP 5 estrelas, liberamos uma condição especial para você trazer acompanhantes.",
  },
];

export function generatePartnerPlaybook({
  restaurantName,
  cuisine,
  seasonId,
  groupSize,
}: {
  restaurantName: string;
  cuisine: string;
  seasonId: SeasonId;
  groupSize: number;
}) {
  const season = SEASONS[seasonId] || SEASONS.dezembro;
  return {
    title: `${season.label} no ${restaurantName} (${groupSize} lugares)`,
    description: `Experiência temática de ${cuisine} preparada para ${groupSize} pessoas com menu fechado, reserva prioritária no salão e ambientação especial.`,
    decorChecklist: [
      season.defaultDecorTip,
      `Placa de boas-vindas personalizada para grupos de até ${groupSize} pessoas.`,
      "QR Code exclusivo na mesa para check-in rápido e crédito de Giftback ao final.",
    ],
    inviteMessage: `Celebre ${season.label} no ${restaurantName}! Reservamos uma experiência exclusiva de ${cuisine} para seu grupo de ${groupSize} pessoas com benefício especial no salão pelo iFood Comer Fora.`,
  };
}

export function parseCampaignMeta(campaign: {
  title: string;
  kind?: string | null;
  season_id?: string | null;
  max_spots?: number | null;
  event_date_label?: string | null;
}): {
  kind: "idle" | "event" | "winback";
  seasonId: SeasonId;
  cleanTitle: string;
  maxSpots: number;
  dateLabel: string;
} {
  const explicitKind = campaign.kind;
  const rawSeason = (campaign.season_id || "").toLowerCase() as SeasonId;
  const validSeason: SeasonId = SEASONS[rawSeason] ? rawSeason : "dezembro";

  if (explicitKind === "event" || explicitKind === "winback" || explicitKind === "idle") {
    return {
      kind: explicitKind,
      seasonId: explicitKind === "event" ? validSeason : "default",
      cleanTitle: campaign.title.replace(/^\[(EVENTO:[a-z]+|WINBACK)\]\s*/i, ""),
      maxSpots: Number(campaign.max_spots) > 0 ? Number(campaign.max_spots) : 20,
      dateLabel:
        campaign.event_date_label || `${SEASONS[validSeason].monthLabel} • Reserva Aberta`,
    };
  }

  // Retrocompatibilidade com registros antigos
  const eventMatch = campaign.title.match(/^\[EVENTO:([a-z]+)\]\s*(.*)$/i);
  if (eventMatch) {
    const parsedSeason = eventMatch[1].toLowerCase() as SeasonId;
    const seasonId = SEASONS[parsedSeason] ? parsedSeason : "dezembro";
    return {
      kind: "event",
      seasonId,
      cleanTitle: eventMatch[2] || campaign.title,
      maxSpots: Number(campaign.max_spots) > 0 ? Number(campaign.max_spots) : 20,
      dateLabel: campaign.event_date_label || `${SEASONS[seasonId].monthLabel} • Reserva Aberta`,
    };
  }

  const winbackMatch = campaign.title.match(/^\[WINBACK\]\s*(.*)$/i);
  if (winbackMatch) {
    return {
      kind: "winback",
      seasonId: "default",
      cleanTitle: winbackMatch[1] || campaign.title,
      maxSpots: 20,
      dateLabel: "Convite Ativo",
    };
  }

  return {
    kind: "idle",
    seasonId: "default",
    cleanTitle: campaign.title,
    maxSpots: 20,
    dateLabel: "Horário Ocioso",
  };
}