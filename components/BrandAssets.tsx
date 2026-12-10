"use client";

import React from "react";
import type { RestaurantLocation } from "@/lib/restaurantMeta";

export function IFoodTopLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-10 h-10 rounded-2xl bg-[#EA1D2C] flex flex-col items-center justify-center shadow-sm">
        <span className="text-white font-black text-[13px] tracking-tighter leading-none">
          iFood
        </span>
        <svg className="w-6 h-2.5 mt-0.5" viewBox="0 0 36 12" fill="none">
          <path
            d="M3 3C11 11 25 11 33 3"
            stroke="white"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M28 2.5L33.5 3L31.5 8"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <span className="font-black text-lg tracking-tight text-zinc-900 block">
          iFood
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 block">
          Ecossistema Salão
        </span>
      </div>
    </div>
  );
}

type BrandVisual = {
  bgGradient: string;
  badgeBg: string;
  accent: string;
  tagline: string;
  icon: React.ReactNode;
};

function getBrandVisual(id: string, cuisine: string): BrandVisual {
  const key = `${id} ${cuisine}`.toLowerCase();

  if (key.includes("burger") || key.includes("hamb")) {
    return {
      bgGradient: "from-[#7C2D12] via-[#B45309] to-[#EA580C]",
      badgeBg: "#EA580C",
      accent: "#FDBA74",
      tagline: "Smash & Parrilla Artesanal",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M6 13C6 8.5 10.5 6 16 6C21.5 6 26 8.5 26 13H6Z" fill="#FDE68A" />
          <rect x="5" y="15" width="22" height="3.5" rx="1.75" fill="#78350F" />
          <path d="M5 14L10 16L16 14L22 16L27 14" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" />
          <path d="M6 20.5H26C26 23.5 23 25 16 25C9 25 6 23.5 6 20.5Z" fill="#FCD34D" />
        </svg>
      ),
    };
  }

  if (key.includes("sushi") || key.includes("kai") || key.includes("japon")) {
    return {
      bgGradient: "from-[#0F172A] via-[#1E293B] to-[#BE123C]",
      badgeBg: "#BE123C",
      accent: "#FDA4AF",
      tagline: "Cozinha Japonesa Contemporânea",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <rect x="6" y="10" width="20" height="12" rx="6" fill="#FFFFFF" />
          <rect x="10" y="12.5" width="12" height="7" rx="3.5" fill="#FB7185" />
          <path d="M5 7L27 25" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  if (key.includes("cantina") || key.includes("lia") || key.includes("massa")) {
    return {
      bgGradient: "from-[#14532D] via-[#166534] to-[#B91C1C]",
      badgeBg: "#15803D",
      accent: "#86EFAC",
      tagline: "Massas Frescas & Trattoria",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M6 17H26C25 22.5 21 25 16 25C11 25 7 22.5 6 17Z" fill="#FFFFFF" />
          <path d="M8 14C11 11 14 15 16 12C18 9 21 14 24 12" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="13" r="2.2" fill="#EF4444" />
        </svg>
      ),
    };
  }

  if (key.includes("forno") || key.includes("brasa") || key.includes("parrilla")) {
    return {
      bgGradient: "from-[#450A0A] via-[#991B1B] to-[#D97706]",
      badgeBg: "#B91C1C",
      accent: "#FCD34D",
      tagline: "Cortes na Brasa & Fogo Alto",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path
            d="M16 5C19 10 23 13 23 18.5C23 22.6 19.9 26 16 26C12.1 26 9 22.6 9 18.5C9 15 11.5 12 13 10C13 13 15 14 16 11C16.5 9 16 7 16 5Z"
            fill="#FBBF24"
          />
          <circle cx="16" cy="20" r="3" fill="#EF4444" />
        </svg>
      ),
    };
  }

  if (key.includes("vila") || key.includes("fidalga") || key.includes("brasil")) {
    return {
      bgGradient: "from-[#064E3B] via-[#047857] to-[#D97706]",
      badgeBg: "#047857",
      accent: "#FDE68A",
      tagline: "Gastronomia Brasileira Autoral",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M16 5C22 9 24 16 19 23C15 26 11 25 9 21C7 15 10 9 16 5Z" fill="#34D399" />
          <path d="M16 8V24" stroke="#064E3B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  if (key.includes("jardins") || key.includes("osteria") || key.includes("lorena") || key.includes("vinho")) {
    return {
      bgGradient: "from-[#4C0519] via-[#881337] to-[#9F1239]",
      badgeBg: "#881337",
      accent: "#FECDD3",
      tagline: "Osteria & Adega Selecionada",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M10 6H22L20.5 14C20 16.5 18 18 16 18C14 18 12 16.5 11.5 14L10 6Z" fill="#FDA4AF" />
          <path d="M16 18V25M12 25H20" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  if (key.includes("mariana") || key.includes("aurea") || key.includes("drink")) {
    return {
      bgGradient: "from-[#3B0764] via-[#6B21A8] to-[#DB2777]",
      badgeBg: "#7E22CE",
      accent: "#F0ABFC",
      tagline: "Bistrô Noturno & Coquetelaria",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M7 8H25L16 18L7 8Z" fill="#F5D0FE" />
          <path d="M16 18V25M11.5 25H20.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="21" cy="7" r="2.5" fill="#FBBF24" />
        </svg>
      ),
    };
  }

  if (key.includes("tatuape") || key.includes("mar") || key.includes("frutos")) {
    return {
      bgGradient: "from-[#0C4A6E] via-[#0369A1] to-[#0D9488]",
      badgeBg: "#0369A1",
      accent: "#7DD3FC",
      tagline: "Peixes Frescos & Brasa Marinha",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M6 16C10 10 18 10 23 16C18 22 10 22 6 16Z" fill="#BAE6FD" />
          <path d="M22 16L27 11V21L22 16Z" fill="#38BDF8" />
          <circle cx="11" cy="15" r="1.5" fill="#0C4A6E" />
        </svg>
      ),
    };
  }

  if (key.includes("verde") || key.includes("raiz") || key.includes("saud") || key.includes("bowl")) {
    return {
      bgGradient: "from-[#14532D] via-[#15803D] to-[#65A30D]",
      badgeBg: "#16A34A",
      accent: "#BEF264",
      tagline: "Bowls Saudáveis & Cozinha Leve",
      icon: (
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M6 16H26C26 22 21.5 25 16 25C10.5 25 6 22 6 16Z" fill="#FFFFFF" />
          <circle cx="12" cy="13" r="3" fill="#84CC16" />
          <circle cx="19" cy="13" r="3.5" fill="#F97316" />
        </svg>
      ),
    };
  }

  // Default: Bistrô do Sol
  return {
    bgGradient: "from-[#78350F] via-[#B45309] to-[#EA1D2C]",
    badgeBg: "#D97706",
    accent: "#FDE68A",
    tagline: "Cozinha Contemporânea & Executiva",
    icon: (
      <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
        <circle cx="16" cy="16" r="6" fill="#FDE047" />
        <path
          d="M16 5V8M16 24V27M5 16H8M24 16H27M8.2 8.2L10.3 10.3M21.7 21.7L23.8 23.8M23.8 8.2L21.7 10.3M10.3 21.7L8.2 23.8"
          stroke="#FEF08A"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  };
}

export function RestaurantLogo({
  id,
  name,
  cuisine,
  size = "md",
}: {
  id: string;
  name: string;
  cuisine: string;
  size?: "sm" | "md" | "lg";
}) {
  const visual = getBrandVisual(id, cuisine);
  const dim =
    size === "sm"
      ? "w-10 h-10 rounded-xl"
      : size === "lg"
        ? "w-14 h-14 rounded-2xl"
        : "w-12 h-12 rounded-2xl";

  return (
    <div
      title={name}
      style={{ backgroundColor: visual.badgeBg }}
      className={`${dim} flex items-center justify-center shadow-sm border border-white/20 shrink-0`}
    >
      {visual.icon}
    </div>
  );
}

export function RestaurantStorefrontHeader({
  id,
  name,
  cuisine,
  badgeText,
}: {
  id: string;
  name: string;
  cuisine: string;
  badgeText?: string;
}) {
  const visual = getBrandVisual(id, cuisine);

  return (
    <div
      className={`px-5 py-4 bg-gradient-to-r ${visual.bgGradient} text-white flex items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <RestaurantLogo id={id} name={name} cuisine={cuisine} size="sm" />
        <div className="min-w-0">
          <h3 className="font-extrabold text-base leading-tight truncate">{name}</h3>
          <p className="text-[11px] text-white/85 truncate">{visual.tagline}</p>
        </div>
      </div>
      {badgeText && (
        <span className="bg-white text-zinc-950 font-extrabold text-xs px-3 py-1.5 rounded-full shadow-sm whitespace-nowrap shrink-0">
          {badgeText}
        </span>
      )}
    </div>
  );
}

export function GoogleMapsWidget({
  restaurantName,
  location,
}: {
  restaurantName: string;
  location: RestaurantLocation;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 overflow-hidden bg-[#F7F7F8]">
      <div className="h-36 w-full relative bg-zinc-200">
        <iframe
          title={`Mapa ${restaurantName}`}
          src={location.embedMapUrl}
          className="w-full h-full border-0"
          loading="lazy"
        />
      </div>
      <div className="p-3.5 flex flex-wrap items-center justify-between gap-2 bg-white">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-zinc-900 truncate">{location.address}</p>
          <p className="text-[11px] text-zinc-500 truncate">{location.reference}</p>
        </div>
        <a
          href={location.directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-extrabold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl whitespace-nowrap transition"
        >
          Abrir Rota ↗
        </a>
      </div>
    </div>
  );
}

export function RealisticQrCode() {
  return (
    <div className="w-16 h-16 bg-white p-1.5 rounded-xl shadow flex items-center justify-center shrink-0">
      <svg viewBox="0 0 36 36" className="w-full h-full" fill="#111827">
        <path d="M2 2h10v10H2V2zm2 2v6h6V4H4zm2 2h2v2H6V6zm18-4h10v10H24V2zm2 2v6h6V4h-6zm2 2h2v2h-2V6zM2 24h10v10H2V24zm2 2v6h6v-6H4zm2 2h2v2H6v-2z" />
        <rect x="14" y="2" width="3" height="3" />
        <rect x="19" y="5" width="3" height="3" />
        <rect x="14" y="9" width="4" height="3" />
        <rect x="2" y="15" width="5" height="3" />
        <rect x="10" y="14" width="4" height="5" />
        <rect x="17" y="15" width="5" height="4" />
        <rect x="25" y="14" width="4" height="4" />
        <rect x="31" y="16" width="3" height="5" />
        <rect x="15" y="22" width="4" height="4" />
        <rect x="22" y="21" width="5" height="3" />
        <rect x="14" y="29" width="5" height="5" />
        <rect x="22" y="27" width="4" height="4" />
        <rect x="29" y="26" width="5" height="8" />
      </svg>
    </div>
  );
}
