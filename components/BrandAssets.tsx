"use client";

import React, { useState } from "react";
import type { RestaurantLocation } from "@/lib/restaurantMeta";

export function IFoodTopLogo() {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div className="flex items-center shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ifood-logo.png"
          alt="iFood"
          onError={() => setImgFailed(true)}
          className="h-9 sm:h-11 w-auto object-contain"
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 180 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-9 sm:h-11 w-auto shrink-0"
      aria-label="iFood"
    >
      <text
        x="4"
        y="54"
        fill="#EA1D2C"
        fontFamily="var(--font-jakarta), system-ui, -apple-system, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="58"
        letterSpacing="-3"
      >
        ifood
      </text>
      <path
        d="M42 66C62 86 98 86 118 66"
        stroke="#EA1D2C"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path d="M104 63H123V82" fill="#EA1D2C" />
    </svg>
  );
}

type BrandCategory = "bistro" | "burger" | "pasta" | "oven" | "japanese" | "healthy";

type BrandTheme = {
  bgGradient: string;
  badgeBg: string;
  accent: string;
  secondary: string;
  tag: string;
  category: BrandCategory;
};

const THEMES: Record<BrandCategory, BrandTheme> = {
  bistro: {
    bgGradient: "from-[#29170E] via-[#593118] to-[#D97706]",
    badgeBg: "#24140C",
    accent: "#F59E0B",
    secondary: "#FEF08A",
    tag: "Bistrô & Contemporâneo",
    category: "bistro",
  },
  burger: {
    bgGradient: "from-[#1F100D] via-[#521910] to-[#EA1D2C]",
    badgeBg: "#1D0F0C",
    accent: "#FF5722",
    secondary: "#FFD166",
    tag: "Smash & Burger",
    category: "burger",
  },
  pasta: {
    bgGradient: "from-[#0E291B] via-[#174A2E] to-[#15803D]",
    badgeBg: "#0F291B",
    accent: "#22C55E",
    secondary: "#FDE047",
    tag: "Cantina & Massas",
    category: "pasta",
  },
  oven: {
    bgGradient: "from-[#290F14] via-[#6B1822] to-[#DC2626]",
    badgeBg: "#260E12",
    accent: "#FB923C",
    secondary: "#FBBF24",
    tag: "Forno & Brasa",
    category: "oven",
  },
  japanese: {
    bgGradient: "from-[#0F172A] via-[#1E1B4B] to-[#E11D48]",
    badgeBg: "#0F172A",
    accent: "#FB7185",
    secondary: "#38BDF8",
    tag: "Cozinha Japonesa",
    category: "japanese",
  },
  healthy: {
    bgGradient: "from-[#064E3B] via-[#047857] to-[#10B981]",
    badgeBg: "#063729",
    accent: "#34D399",
    secondary: "#FEF08A",
    tag: "Frescos & Bowls",
    category: "healthy",
  },
};

function resolveTheme(id: string, name: string, cuisine: string): BrandTheme {
  const n = `${id} ${name}`.toLowerCase();
  const c = cuisine.toLowerCase();

  if (n.includes("forno") || n.includes("brasa") || n.includes("pizza") || n.includes("grill") || n.includes("steak")) {
    return THEMES.oven;
  }
  if (n.includes("cantina") || n.includes("lia") || n.includes("trattoria") || n.includes("pasta") || n.includes("massa")) {
    return THEMES.pasta;
  }
  if (n.includes("bistr") || n.includes("sol") || n.includes("caf")) {
    return THEMES.bistro;
  }
  if (n.includes("burger") || n.includes("fogo") || n.includes("smash") || n.includes("hamb")) {
    return THEMES.burger;
  }
  if (n.includes("sushi") || n.includes("kai") || n.includes("japa") || n.includes("poke") || n.includes("tokyo")) {
    return THEMES.japanese;
  }

  if (c.includes("japon") || c.includes("orient")) return THEMES.japanese;
  if (c.includes("hamb") || c.includes("burger")) return THEMES.burger;
  if (c.includes("pizza") || c.includes("churras") || c.includes("grelh")) return THEMES.oven;
  if (c.includes("ital") || c.includes("massa")) return THEMES.pasta;
  if (c.includes("bistr") || c.includes("contemp")) return THEMES.bistro;

  const keys: BrandCategory[] = ["bistro", "burger", "pasta", "oven", "japanese", "healthy"];
  const hash = Array.from(`${id}:${name}`).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return THEMES[keys[hash % keys.length]];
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
  const theme = resolveTheme(id, name, cuisine);
  const dims =
    size === "sm"
      ? "w-11 h-11 rounded-xl"
      : size === "lg"
        ? "w-16 h-16 rounded-2xl"
        : "w-14 h-14 rounded-2xl";

  return (
    <div
      style={{ backgroundColor: theme.badgeBg }}
      className={`${dims} shrink-0 relative overflow-hidden border border-white/15 shadow-md flex items-center justify-center`}
      title={name}
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <circle cx="52" cy="12" r="18" fill={theme.accent} fillOpacity="0.22" />
        <circle cx="12" cy="54" r="14" fill={theme.secondary} fillOpacity="0.14" />

        {theme.category === "bistro" && (
          <g>
            <circle cx="32" cy="27" r="9" fill={theme.accent} />
            <line x1="32" y1="11" x2="32" y2="15" stroke={theme.secondary} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="20" y1="16" x2="23" y2="19" stroke={theme.secondary} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="44" y1="16" x2="41" y2="19" stroke={theme.secondary} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M15 39C15 31 22.5 27 32 27C41.5 27 49 31 49 39H15Z" fill="#FFFFFF" />
            <rect x="13" y="42" width="38" height="4" rx="2" fill={theme.secondary} />
          </g>
        )}

        {theme.category === "burger" && (
          <g>
            <path d="M16 26C16 19 23 15 32 15C41 15 48 19 48 26H16Z" fill={theme.secondary} />
            <rect x="14" y="29" width="36" height="5" rx="2.5" fill={theme.accent} />
            <path d="M15 36L21 39L27 36L32 39L37 36L43 39L49 36" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M17 42H47C47 46 42 49 32 49C22 49 17 46 17 42Z" fill={theme.secondary} />
          </g>
        )}

        {theme.category === "pasta" && (
          <g>
            <path d="M14 35C14 44.5 22 49 32 49C42 49 50 44.5 50 35H14Z" fill="#FFFFFF" />
            <path d="M18 32C22 24 42 24 46 32" stroke={theme.secondary} strokeWidth="3.8" strokeLinecap="round" />
            <circle cx="32" cy="28" r="3.8" fill="#EF4444" />
            <path d="M32 24C35 19 41 19 42 23C38 25 35 25 32 24Z" fill={theme.accent} />
            <line x1="23" y1="14" x2="23" y2="25" stroke="#E2E8F0" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}

        {theme.category === "oven" && (
          <g>
            <path
              d="M15 47V31C15 21.5 22.5 15 32 15C41.5 15 49 21.5 49 31V47H15Z"
              stroke={theme.secondary}
              strokeWidth="3.5"
              fill="#FFFFFF"
              fillOpacity="0.1"
            />
            <path
              d="M32 23C35 28 40 31 40 37C40 42 36.5 45 32 45C27.5 45 24 42 24 37C24 32 28 29 29.5 26C30.2 28 31.2 28.5 31.8 26.5C32.2 25 31.8 24 32 23Z"
              fill={theme.accent}
            />
            <circle cx="32" cy="39" r="3.5" fill={theme.secondary} />
          </g>
        )}

        {theme.category === "japanese" && (
          <g>
            <rect x="15" y="22" width="34" height="21" rx="10.5" fill="#FFFFFF" />
            <rect x="27" y="22" width="10" height="21" fill="#1E293B" />
            <ellipse cx="32" cy="24" rx="11" ry="4.5" fill={theme.accent} />
            <line x1="13" y1="15" x2="51" y2="12" stroke={theme.secondary} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {theme.category === "healthy" && (
          <g>
            <path
              d="M32 15C43 15 49 24 47 35C45 45 36 49 26 47C18 45 15 36 18 27C21 19 26 15 32 15Z"
              fill={theme.accent}
            />
            <path d="M23 42C28 34 34 28 42 22" stroke="#063729" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
      </svg>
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
  const theme = resolveTheme(id, name, cuisine);

  return (
    <div className={`relative h-20 w-full bg-gradient-to-r ${theme.bgGradient} px-4 flex items-center justify-between overflow-hidden`}>
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
          backgroundSize: "12px 12px",
        }}
      />
      <div className="relative z-10 flex items-center gap-3 min-w-0">
        <RestaurantLogo id={id} name={name} cuisine={cuisine} size="sm" />
        <div className="min-w-0">
          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-white/85 bg-black/25 px-2 py-0.5 rounded-full">
            {theme.tag}
          </span>
          <h4 className="text-white font-extrabold text-sm sm:text-base truncate mt-0.5">{name}</h4>
        </div>
      </div>

      {badgeText && (
        <span className="relative z-10 bg-white text-[#1A1A1A] font-extrabold text-xs px-3 py-1.5 rounded-full shadow-md shrink-0">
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
    <div className="rounded-2xl border border-zinc-200 bg-[#F7F7F8] overflow-hidden">
      <div className="relative h-36 w-full bg-zinc-200">
        <iframe
          title={`Mapa de ${restaurantName}`}
          src={location.embedUrl}
          className="w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border-t border-zinc-200/80">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
            Localização • {location.reference}
          </p>
          <p className="text-xs font-bold text-zinc-800 truncate mt-0.5">{location.address}</p>
        </div>
        <a
          href={location.directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold whitespace-nowrap shadow-sm transition shrink-0"
        >
          <span>Abrir Rota</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  );
}

export function RealisticQrCode() {
  return (
    <div className="p-2.5 bg-white rounded-2xl shadow-md border border-zinc-200 shrink-0">
      <svg viewBox="0 0 64 64" className="w-16 h-16" fill="none">
        <rect x="4" y="4" width="18" height="18" rx="3" stroke="#18181B" strokeWidth="4" />
        <rect x="10" y="10" width="6" height="6" fill="#EA1D2C" />
        <rect x="42" y="4" width="18" height="18" rx="3" stroke="#18181B" strokeWidth="4" />
        <rect x="48" y="10" width="6" height="6" fill="#18181B" />
        <rect x="4" y="42" width="18" height="18" rx="3" stroke="#18181B" strokeWidth="4" />
        <rect x="10" y="48" width="6" height="6" fill="#18181B" />
        <rect x="28" y="6" width="6" height="6" fill="#18181B" />
        <rect x="28" y="18" width="6" height="12" fill="#EA1D2C" />
        <rect x="6" y="28" width="12" height="6" fill="#18181B" />
        <rect x="24" y="34" width="14" height="6" fill="#18181B" />
        <rect x="44" y="28" width="14" height="6" fill="#18181B" />
        <rect x="30" y="46" width="8" height="12" fill="#18181B" />
        <rect x="44" y="42" width="14" height="6" fill="#EA1D2C" />
        <rect x="48" y="52" width="10" height="6" fill="#18181B" />
      </svg>
    </div>
  );
}
