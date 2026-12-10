export type SeasonId =
  | "default"
  | "dezembro"
  | "namorados"
  | "carnaval"
  | "maes"
  | "halloween";

export type SeasonConfig = {
  id: SeasonId;
  label: string;
  monthLabel: string;
  badge: string;
  heroGradient: string;
  accentHex: string;
  particleLabel: string;
  defaultDecorTip: string;
  defaultGroupIdea: string;
};

export const SEASONS: Record<SeasonId, SeasonConfig> = {
  default: {
    id: "default",
    label: "Padrão Comer Fora",
    monthLabel: "Dia a dia",
    badge: "Experiência Clássica",
    heroGradient: "from-[#EA1D2C] via-[#D41423] to-[#990B16]",
    accentHex: "#EA1D2C",
    particleLabel: "Tema padrão ativo",
    defaultDecorTip: "Iluminação acolhedora e cardápio QR Code visível na mesa.",
    defaultGroupIdea: "Combo Executivo & Happy Hour de semana",
  },
  dezembro: {
    id: "dezembro",
    label: "Natal & Confraternizações",
    monthLabel: "Dezembro",
    badge: "Especial Fim de Ano",
    heroGradient: "from-[#0F2942] via-[#1B436B] to-[#991B1B]",
    accentHex: "#38BDF8",
    particleLabel: "Clima de Dezembro • Neve + Gorro de Papai Noel",
    defaultDecorTip:
      "Luzes quentes (fairy lights), centro de mesa natalino, playlist jazz/natalina e welcome drink espumante para grupos.",
    defaultGroupIdea:
      "Pacote Confraternização de Fim de Ano (8 a 25 pessoas): Entrada + Prato Principal + Sobremesa com comanda individual.",
  },
  namorados: {
    id: "namorados",
    label: "Dia dos Namorados",
    monthLabel: "Junho",
    badge: "Noite Romântica",
    heroGradient: "from-[#881337] via-[#BE123C] to-[#EA1D2C]",
    accentHex: "#FB7185",
    particleLabel: "Mês dos Namorados • Corações ativados",
    defaultDecorTip:
      "Velas de LED nas mesas para dois, pétalas secas no sousplat, iluminação dimerizada e foto instantânea cortesia.",
    defaultGroupIdea:
      "Menu Degustação a Dois com sobremesa compartilhada e reserva prioritária de janela.",
  },
  carnaval: {
    id: "carnaval",
    label: "Carnaval & Esquenta",
    monthLabel: "Fevereiro",
    badge: "Folia & Amigos",
    heroGradient: "from-[#4C1D95] via-[#B45309] to-[#EA1D2C]",
    accentHex: "#F59E0B",
    particleLabel: "Clima de Carnaval • Trombetas e Confetes",
    defaultDecorTip:
      "Painel instagramável colorido na entrada, copos reutilizáveis personalizados e área aberta ventilada.",
    defaultGroupIdea:
      "Esquenta de Bloco & After: Balde de bebidas + porções para compartilhar com checkout rápido.",
  },
  maes: {
    id: "maes",
    label: "Dia das Mães em Família",
    monthLabel: "Maio",
    badge: "Almoço em Família",
    heroGradient: "from-[#881337] via-[#BE123C] to-[#E11D48]",
    accentHex: "#F43F5E",
    particleLabel: "Mês das Mães • Rosas Vermelhas & Corações",
    defaultDecorTip:
      "Arranjos de rosas vermelhas naturais nas mesas grandes (6+ lugares) e cartão personalizado com mensagem da família.",
    defaultGroupIdea:
      "Almoço Especial de Domingo em Família com sobremesa cortesia e rosa vermelha para as mães.",
  },
  halloween: {
    id: "halloween",
    label: "Halloween & Noite Temática",
    monthLabel: "Outubro",
    badge: "Edição Halloween",
    heroGradient: "from-[#18181B] via-[#4C1D95] to-[#C2410C]",
    accentHex: "#F97316",
    particleLabel: "Outubro Halloween • Abóboras & Teias de Aranha",
    defaultDecorTip:
      "Teias decorativas na entrada, abóboras iluminadas no balcão, iluminação âmbar indireta e drink assinatura com gelo seco.",
    defaultGroupIdea:
      "Noite de Halloween com drinks temáticos, petiscos especiais e benefício exclusivo para grupos fantasiados.",
  },
};

export type CalendarEventItem = {
  id: string;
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

export const DEFAULT_CALENDAR_EVENTS: CalendarEventItem[] = [
  {
    id: "ev-dez-1",
    dateLabel: "18 Dez • Sexta (19h–23h)",
    seasonId: "dezembro",
    title: "Confraternização de Fim de Ano • Menu Fechado Grupo",
    restaurantId: "rest-forno",
    restaurantName: "Forno & Brasa",
    description:
      "Mesa reservada para equipes e amigos com rodízio de entradas na brasa, prato principal e sobremesa natalina.",
    decorHighlight: "Salão decorado com luzes de Natal, mesa longa dedicada e welcome drink.",
    availableSpots: 18,
    discountPercent: 20,
  },
  {
    id: "ev-nam-1",
    dateLabel: "12 Jun • Jantar (20h–23h30)",
    seasonId: "namorados",
    title: "Jantar à Luz de Velas • Especial Dia dos Namorados",
    restaurantId: "rest-jardins",
    restaurantName: "Osteria Lorena",
    description:
      "Sequência romântica em 3 tempos com entrada para compartilhar, massa artesanal e sobremesa do chef.",
    decorHighlight: "Mesas íntimas com velas, iluminação baixa e trilha sonora acústica.",
    availableSpots: 12,
    discountPercent: 18,
  },
  {
    id: "ev-car-1",
    dateLabel: "14 Fev • Sábado (13h–18h)",
    seasonId: "carnaval",
    title: "Esquenta & Pós-Bloco com Porções para Compartilhar",
    restaurantId: "rest-vila",
    restaurantName: "Quintal da Fidalga",
    description:
      "Petiscos brasileiros, caipirinhas especiais e pratos para compartilhar sem fila na Vila Madalena.",
    decorHighlight: "Ambientação festiva de verão, trombetas decorativas e ponto de fotos na entrada.",
    availableSpots: 24,
    discountPercent: 20,
  },
  {
    id: "ev-mae-1",
    dateLabel: "10 Mai • Domingo (12h–16h)",
    seasonId: "maes",
    title: "Almoço de Domingo em Família • Especial Dia das Mães",
    restaurantId: "rest-cantina",
    restaurantName: "Cantina da Lia",
    description:
      "Massas frescas artesanais para toda a família com tiramisu cortesia e rosa vermelha na mesa.",
    decorHighlight: "Arranjos de rosas vermelhas naturais e mesas amplas preparadas para famílias.",
    availableSpots: 14,
    discountPercent: 20,
  },
  {
    id: "ev-hal-1",
    dateLabel: "31 Out • Sábado (19h–00h)",
    seasonId: "halloween",
    title: "Noite de Halloween • Drinks & Petiscos Assombrados",
    restaurantId: "rest-mariana",
    restaurantName: "Casa Áurea",
    description:
      "Combinado noturno com coquetéis autorais temáticos e menu degustação especial de Halloween.",
    decorHighlight: "Abóboras iluminadas, teias cênicas e iluminação âmbar e roxa no salão.",
    availableSpots: 16,
    discountPercent: 20,
  },
];

export type WinbackCohort = {
  id: string;
  name: string;
  type: "Churn Delivery" | "Visitante Único" | "Lead Local";
  audienceSize: number;
  inactivityDays: number;
  recommendedChannel: string;
  defaultHook: string;
};

export const WINBACK_COHORTS: WinbackCohort[] = [
  {
    id: "cohort-churn-45",
    name: "Clientes inativos no Delivery (+45 dias sem pedir)",
    type: "Churn Delivery",
    audienceSize: 340,
    inactivityDays: 45,
    recommendedChannel: "Push iFood + WhatsApp Opt-in",
    defaultHook: "Que tal matar a saudade hoje direto no nosso salão com benefício exclusivo?",
  },
  {
    id: "cohort-salon-1x",
    name: "Visitaram o salão 1 vez e não retornaram (30 dias)",
    type: "Visitante Único",
    audienceSize: 128,
    inactivityDays: 30,
    recommendedChannel: "Carteira Giftback + SMS",
    defaultHook: "Sua segunda visita vale entrada ou desconto especial na mesa hoje.",
  },
  {
    id: "cohort-local-leads",
    name: "Leads da região (trabalham/moram a 1km e nunca pediram)",
    type: "Lead Local",
    audienceSize: 890,
    inactivityDays: 0,
    recommendedChannel: "Vitrine Comer Fora + Geolocalização",
    defaultHook: "Conheça nosso salão hoje sem fila e desbloqueie seu primeiro benefício.",
  },
];

export function generatePartnerPlaybook(params: {
  restaurantName: string;
  cuisine: string;
  seasonId: SeasonId;
  groupSize: number;
}) {
  const season = SEASONS[params.seasonId];
  const isDecember = params.seasonId === "dezembro";

  return {
    title: isDecember
      ? `Confraternização de Fim de Ano • ${params.restaurantName} (${params.groupSize} lugares)`
      : `${season.label} • Experiência Especial ${params.restaurantName}`,
    description: `${season.defaultGroupIdea} | Ambientação: ${season.defaultDecorTip} | Vagas reservadas: ${params.groupSize} pessoas.`,
    decorChecklist: [
      season.defaultDecorTip,
      `Placa de mesa com QR Code Comer Fora para check-in sem fila (${params.cuisine}).`,
      "Treinamento rápido da brigada para recepcionar reservas do app com welcome item.",
    ],
    inviteMessage: `Olá! Estamos organizando pacotes especiais de ${season.label} no ${params.restaurantName} para grupos de até ${params.groupSize} pessoas, com ambientação temática e benefício exclusivo pelo iFood Comer Fora.`,
  };
}

export function parseCampaignMeta(campaign: { title: string; description: string }) {
  const eventMatch = campaign.title.match(/^\[EVENTO:([a-z]+)\]\s*(.*)$/i);
  if (eventMatch) {
    const rawSeason = eventMatch[1].toLowerCase() as SeasonId;
    const seasonId: SeasonId = rawSeason in SEASONS ? rawSeason : "dezembro";
    return {
      kind: "event" as const,
      seasonId,
      cleanTitle: eventMatch[2].trim(),
    };
  }

  const winbackMatch = campaign.title.match(/^\[WINBACK\]\s*(.*)$/i);
  if (winbackMatch) {
    return {
      kind: "winback" as const,
      seasonId: "default" as SeasonId,
      cleanTitle: winbackMatch[1].trim(),
    };
  }

  return {
    kind: "idle" as const,
    seasonId: "default" as SeasonId,
    cleanTitle: campaign.title,
  };
}
