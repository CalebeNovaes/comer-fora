export type RestaurantLocation = {
  address: string;
  neighborhood: string;
  reference: string;
  directionsUrl: string;
  embedUrl: string;
};

export type SalonQueueStatus = {
  isFree: boolean;
  queueCount: number;
  waitMinutes: number;
  label: string;
  sublabel: string;
};

const KNOWN_LOCATIONS: Record<string, { address: string; neighborhood: string; reference: string }> = {
  bistro: {
    address: "Rua Amauri, 255 - Itaim Bibi, São Paulo - SP",
    neighborhood: "Itaim Bibi",
    reference: "Polo Faria Lima • 4 min a pé",
  },
  burger: {
    address: "Rua Augusta, 1524 - Consolação, São Paulo - SP",
    neighborhood: "Consolação / Paulista",
    reference: "Corredor Paulista • Metrô Consolação",
  },
  cantina: {
    address: "Rua dos Pinheiros, 480 - Pinheiros, São Paulo - SP",
    neighborhood: "Pinheiros",
    reference: "Polo Pinheiros • Próximo à Fradique",
  },
  forno: {
    address: "Av. Roque Petroni Júnior, 1089 - Brooklin, São Paulo - SP",
    neighborhood: "Brooklin / Morumbi",
    reference: "Eixo Berrini • Acesso Piso Lazer",
  },
  sushi: {
    address: "Rua Galvão Bueno, 412 - Liberdade, São Paulo - SP",
    neighborhood: "Liberdade",
    reference: "Polo Liberdade • 250m do Metrô",
  },
};

export function getRestaurantLocation(id: string, name: string): RestaurantLocation {
  const keySource = `${id} ${name}`.toLowerCase();
  let matched = KNOWN_LOCATIONS.bistro;

  if (keySource.includes("burger") || keySource.includes("fogo")) {
    matched = KNOWN_LOCATIONS.burger;
  } else if (keySource.includes("cantina") || keySource.includes("lia")) {
    matched = KNOWN_LOCATIONS.cantina;
  } else if (keySource.includes("forno") || keySource.includes("brasa")) {
    matched = KNOWN_LOCATIONS.forno;
  } else if (keySource.includes("sushi") || keySource.includes("kai")) {
    matched = KNOWN_LOCATIONS.sushi;
  }

  const query = encodeURIComponent(`${name}, ${matched.address}`);

  return {
    address: matched.address,
    neighborhood: matched.neighborhood,
    reference: matched.reference,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${query}`,
    embedUrl: `https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`,
  };
}

export function getSalonQueueStatus(params: {
  restaurantId: string;
  hasActiveCampaign: boolean;
  maxIdlePercent: number;
  liveCheckinsCount: number;
}): SalonQueueStatus {
  const { restaurantId, hasActiveCampaign, maxIdlePercent, liveCheckinsCount } = params;

  if (hasActiveCampaign || maxIdlePercent >= 45) {
    return {
      isFree: true,
      queueCount: 0,
      waitMinutes: 0,
      label: "Sem fila • Mesas livres agora",
      sublabel: "Janela de baixa lotação no salão",
    };
  }

  const hash = Array.from(restaurantId).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const queueCount = 3 + ((hash + liveCheckinsCount) % 5);
  const waitMinutes = queueCount * 4;

  return {
    isFree: false,
    queueCount,
    waitMinutes,
    label: `Fila: ${queueCount} pessoas (~${waitMinutes} min)`,
    sublabel: "Alta procura presencial neste horário",
  };
}
