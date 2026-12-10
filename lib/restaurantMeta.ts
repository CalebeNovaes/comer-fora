export type RestaurantLocation = {
  address: string;
  neighborhood: string;
  reference: string;
  lat: number;
  lng: number;
  mapsQueryUrl: string;
  directionsUrl: string;
  embedMapUrl: string;
};

export type RealtimeHub = {
  id: string;
  name: string;
  category: "Evento Gastronômico" | "Shopping" | "Polo Corporativo & Cultural";
  neighborhood: string;
  lat: number;
  lng: number;
  contextHint: string;
};

export const SP_FALLBACK_HUB = {
  label: "Feira Cultural & Gastronômica • Av. Paulista (Polo SP)",
  neighborhood: "Bela Vista / Jardins",
  lat: -23.5614,
  lng: -46.6559,
};

export const REALTIME_HUBS: RealtimeHub[] = [
  {
    id: "hub-ibirapuera",
    name: "Festival Gastronômico • Parque Ibirapuera",
    category: "Evento Gastronômico",
    neighborhood: "Vila Mariana / Moema",
    lat: -23.5874,
    lng: -46.6576,
    contextHint: "Saindo de festival gastronômico ao ar livre buscando almoço ou jantar próximo",
  },
  {
    id: "hub-eldorado",
    name: "Shopping Eldorado & Estação Hebraica",
    category: "Shopping",
    neighborhood: "Pinheiros",
    lat: -23.5724,
    lng: -46.6958,
    contextHint: "Estou no Shopping Eldorado e quero opções boas de restaurante aqui perto",
  },
  {
    id: "hub-paulista",
    name: "Feira Cultural & Gastronômica • Av. Paulista",
    category: "Polo Corporativo & Cultural",
    neighborhood: "Bela Vista / Jardins",
    lat: -23.5614,
    lng: -46.6559,
    contextHint: "Passeando na Av. Paulista e procurando um lugar sem fila para comer agora",
  },
  {
    id: "hub-analia",
    name: "Shopping Anália Franco",
    category: "Shopping",
    neighborhood: "Tatuapé",
    lat: -23.5615,
    lng: -46.5608,
    contextHint: "Estou no Shopping Anália Franco querendo jantar bem na região do Tatuapé",
  },
  {
    id: "hub-liberdade",
    name: "Feirinha Gastronômica da Liberdade",
    category: "Evento Gastronômico",
    neighborhood: "Liberdade",
    lat: -23.5553,
    lng: -46.6356,
    contextHint: "Visitando a feira da Liberdade e buscando restaurante com benefício no salão",
  },
];

function buildUrls(address: string, lat: number, lng: number) {
  const encoded = encodeURIComponent(address);
  const delta = 0.0045;
  const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
  return {
    mapsQueryUrl: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encoded}`,
    embedMapUrl: `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`,
  };
}

export const RESTAURANT_LOCATIONS: Record<string, RestaurantLocation> = {
  "rest-bistro": {
    address: "Rua Pedroso Alvarenga, 706 - Itaim Bibi, São Paulo - SP",
    neighborhood: "Itaim Bibi",
    reference: "Corredor gastronômico Pedroso Alvarenga • Próximo à Av. Faria Lima",
    lat: -23.5844,
    lng: -46.6789,
    ...buildUrls("Rua Pedroso Alvarenga, 706 - Itaim Bibi, São Paulo - SP", -23.5844, -46.6789),
  },
  "rest-burger": {
    address: "Rua dos Pinheiros, 320 - Pinheiros, São Paulo - SP",
    neighborhood: "Pinheiros",
    reference: "A 3 min a pé do Metrô Fradique Coutinho",
    lat: -23.5653,
    lng: -46.6834,
    ...buildUrls("Rua dos Pinheiros, 320 - Pinheiros, São Paulo - SP", -23.5653, -46.6834),
  },
  "rest-cantina": {
    address: "Rua Avanhandava, 40 - Bela Vista, São Paulo - SP",
    neighborhood: "Bela Vista / Consolação",
    reference: "Boulevard gastronômico iluminado • Travessa da Rua Augusta",
    lat: -23.5504,
    lng: -46.6472,
    ...buildUrls("Rua Avanhandava, 40 - Bela Vista, São Paulo - SP", -23.5504, -46.6472),
  },
  "rest-forno": {
    address: "Rua Ferreira de Araújo, 732 - Pinheiros, São Paulo - SP",
    neighborhood: "Pinheiros / Alto de Pinheiros",
    reference: "Rua arborizada gastronômica • Próximo ao Shopping Eldorado",
    lat: -23.5648,
    lng: -46.6975,
    ...buildUrls("Rua Ferreira de Araújo, 732 - Pinheiros, São Paulo - SP", -23.5648, -46.6975),
  },
  "rest-sushi": {
    address: "Rua Galvão Bueno, 425 - Liberdade, São Paulo - SP",
    neighborhood: "Liberdade",
    reference: "A 250m da Estação Japão-Liberdade do Metrô",
    lat: -23.5579,
    lng: -46.6348,
    ...buildUrls("Rua Galvão Bueno, 425 - Liberdade, São Paulo - SP", -23.5579, -46.6348),
  },
  "rest-vila": {
    address: "Rua Fidalga, 314 - Vila Madalena, São Paulo - SP",
    neighborhood: "Vila Madalena",
    reference: "Coração boêmio e gastronômico da Vila Madalena",
    lat: -23.5567,
    lng: -46.6901,
    ...buildUrls("Rua Fidalga, 314 - Vila Madalena, São Paulo - SP", -23.5567, -46.6901),
  },
  "rest-jardins": {
    address: "Alameda Lorena, 1821 - Jardins, São Paulo - SP",
    neighborhood: "Jardins",
    reference: "Esquina com Rua Augusta • Próximo à Av. Paulista",
    lat: -23.5632,
    lng: -46.6695,
    ...buildUrls("Alameda Lorena, 1821 - Jardins, São Paulo - SP", -23.5632, -46.6695),
  },
  "rest-mariana": {
    address: "Rua Áurea, 307 - Vila Mariana, São Paulo - SP",
    neighborhood: "Vila Mariana",
    reference: "A 6 min do Parque Ibirapuera e Metrô Ana Rosa",
    lat: -23.5858,
    lng: -46.6419,
    ...buildUrls("Rua Áurea, 307 - Vila Mariana, São Paulo - SP", -23.5858, -46.6419),
  },
  "rest-tatuape": {
    address: "Rua Itapura, 1120 - Tatuapé, São Paulo - SP",
    neighborhood: "Tatuapé",
    reference: "Polo gastronômico da Zona Leste • Próximo ao Shopping Anália Franco",
    lat: -23.5458,
    lng: -46.5736,
    ...buildUrls("Rua Itapura, 1120 - Tatuapé, São Paulo - SP", -23.5458, -46.5736),
  },
  "rest-verde": {
    address: "Av. Brigadeiro Faria Lima, 2705 - Jardim Paulistano, São Paulo - SP",
    neighborhood: "Faria Lima / Itaim",
    reference: "Eixo financeiro Faria Lima • Em frente ao Shopping Iguatemi",
    lat: -23.5754,
    lng: -46.6892,
    ...buildUrls("Av. Brigadeiro Faria Lima, 2705 - Jardim Paulistano, São Paulo - SP", -23.5754, -46.6892),
  },
};

export function getRestaurantLocation(id: string, name: string): RestaurantLocation {
  if (RESTAURANT_LOCATIONS[id]) return RESTAURANT_LOCATIONS[id];
  const fallbackAddr = `${name}, São Paulo - SP`;
  return {
    address: fallbackAddr,
    neighborhood: "São Paulo",
    reference: "Unidade integrada ao iFood Comer Fora",
    lat: -23.5614,
    lng: -46.6559,
    ...buildUrls(fallbackAddr, -23.5614, -46.6559),
  };
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function formatTravelEstimate(distanceKm: number): string {
  if (distanceKm <= 1.2) {
    const meters = Math.max(120, Math.round(distanceKm * 1000));
    const walkMin = Math.max(2, Math.round(distanceKm * 13));
    return `${meters} m • ~${walkMin} min a pé`;
  }
  const driveMin = Math.max(4, Math.round(distanceKm * 3.2));
  return `${distanceKm.toFixed(1)} km • ~${driveMin} min de carro`;
}

// Avalia apenas check-ins dos últimos 60 minutos (evita que o status trave em "moderado" após testes).
export function getSalonQueueStatus(params: {
  restaurantId: string;
  hasActiveCampaign: boolean;
  maxIdlePercent: number;
  recentCheckinsCount60m: number;
}) {
  if (params.recentCheckinsCount60m >= 4) {
    return {
      isFree: false,
      label: "Movimento moderado • ~10 min",
      sublabel: `${params.recentCheckinsCount60m} check-ins na última hora • Reserva garante prioridade`,
    };
  }
  if (params.maxIdlePercent >= 50 || params.hasActiveCampaign) {
    return {
      isFree: true,
      label: "Salão livre • Sem fila agora",
      sublabel: `${Math.max(45, params.maxIdlePercent)}% de mesas disponíveis nesta janela`,
    };
  }
  return {
    isFree: true,
    label: "Mesas disponíveis • Entrada imediata",
    sublabel: "Validação instantânea pelo app Comer Fora",
  };
}