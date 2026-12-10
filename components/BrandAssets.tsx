"use client";

import React, { useState } from "react";

export function IFoodTopLogo() {
  const [useCustomFile, setUseCustomFile] = useState(true);

  if (useCustomFile) {
    return (
      <div className="flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ifood-logo.png"
          alt="iFood"
          onError={() => setUseCustomFile(false)}
          className="h-10 sm:h-11 w-auto object-contain"
        />
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 164 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-10 sm:h-11 w-auto"
      aria-label="iFood"
    >
      <rect x="0" y="6" width="54" height="54" rx="16" fill="#EA1D2C" />
      <path
        d="M12 37C20 45 34 45 42 36"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M37 33L43.5 35.5L40.5 42"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="23" r="3.2" fill="#FFFFFF" />
      <circle cx="34" cy="23" r="3.2" fill="#FFFFFF" />
      <text
        x="62"
        y="43"
        fill="#EA1D2C"
        fontFamily="var(--font-jakarta), system-ui, sans-serif"
        fontWeight="900"
        fontSize="38"
        letterSpacing="-1.8"
      >
        ifood
      </text>
    </svg>
  );
}

type BrandTheme = {
  bgGradient: string;
  badgeBg: string;
  accent: string;
  secondary: string;
  tag: string;
  monogram: string;
  category: "burger" | "pasta" | "japanese" | "grill" | "healthy" | "cafe";
};

function resolveTheme(id: string, name: string, cuisine: string): BrandTheme {
  const key = `${id} ${name} ${cuisine}`.toLowerCase();

  if (key.includes("burger") || key.includes("fogo") || key.includes("smash") || key.includes("hamb")) {
    return {
      bgGradient: "from-[#1F120E] via-[#4A1C11] to-[#EA1D2C]",
      badgeBg: "#23110D",
      accent: "#FF6B2C",
      secondary: "#FFD166",
      tag: "Smash & Brasa",
      monogram: "BF",
      category: "burger",
    };
  }
  if (key.includes("cantina") || key.includes("ital") || key.includes("pasta") || key.includes("massa") || key.includes("pizza")) {
    return {
      bgGradient: "from-[#132A1C] via-[#1E462E] to-[#B91C1C]",
      badgeBg: "#142B1E",
      accent: "#22C55E",
      secondary: "#FDE047",
      tag: "Massas & Forno",
      monogram: "CI",
      category: "pasta",
    };
  }
  if (key.includes("japa") || key.includes("sushi") || key.includes("poke") || key.includes("orient") || key.includes("tokyo") || key.includes("temaki")) {
    return {
      bgGradient: "from-[#0F172A] via-[#1E1B4B] to-[#E11D48]",
      badgeBg: "#111827",
      accent: "#FB7185",
      secondary: "#38BDF8",
      tag: "Cozinha Oriental",
      monogram: "JP",
      category: "japanese",
    };
  }
  if (key.includes("grill") || key.includes("churras") || key.includes("steak") || key.includes("carne") || key.includes("brasa")) {
    return {
      bgGradient: "from-[#1C1917] via-[#442318] to-[#B45309]",
      badgeBg: "#1C1917",
      accent: "#F59E0B",
      secondary: "#FCA5A5",
      tag: "Cortes Nobres",
      monogram: "GR",
      category: "grill",
    };
  }
  if (key.includes("caf") || key.includes("doce") || key.includes("padaria") || key.includes("bistr")) {
    return {
      bgGradient: "from-[#2E1A12] via-[#5C3324] to-[#D97706]",
      badgeBg: "#2A1810",
      accent: "#FBBF24",
      secondary: "#FDE68A",
      tag: "Café & Bistrô",
      monogram: "CF",
      category: "cafe",
    };
  }

  return {
    bgGradient: "from-[#064E3B] via-[#047857] to-[#10B981]",
    badgeBg: "#063729",
    accent: "#34D399",
    secondary: "#FEF08A",
    tag: "Frescos & Bowls",
    monogram: name.slice(0, 2).toUpperCase(),
    category: "healthy",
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
            <path d="M14 34C14 44 22 49 32 49C42 49 50 44 50 34H14Z" fill="#FFFFFF" />
            <path d="M18 31C21 23 43 23 46 31" stroke={theme.secondary} strokeWidth="4" strokeLinecap="round" />
            <circle cx="32" cy="27" r="4" fill="#EF4444" />
            <path d="M26 17C26 14 28 13 28 11" stroke={theme.accent} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M36 17C36 14 38 13 38 11" stroke={theme.accent} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}

        {theme.category === "japanese" && (
          <g>
            <rect x="15" y="21" width="34" height="22" rx="11" fill="#FFFFFF" />
            <rect x="27" y="21" width="10" height="22" fill="#1E293B" />
            <ellipse cx="32" cy="24" rx="11" ry="4.5" fill={theme.accent} />
            <line x1="13" y1="15" x2="51" y2="12" stroke={theme.secondary} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {theme.category === "grill" && (
          <g>
            <path
              d="M32 13C36 20 44 24 44 34C44 42 38.5 49 32 49C25.5 49 20 42 20 34C20 27 25 23 27 19C28 22 30 23 31 20C32 17 31 15 32 13Z"
              fill={theme.accent}
            />
            <path
              d="M32 27C34 31 37 33 37 38C37 42 34.8 45 32 45C29.2 45 27 42 27 38C27 34 30 32 32 27Z"
              fill={theme.secondary}
            />
          </g>
        )}

        {theme.category === "cafe" && (
          <g>
            <path d="M18 25H42V36C42 42.5 37 47 30 47C23 47 18 42.5 18 36V25Z" fill="#FFFFFF" />
            <path d="M42 28H46C48.5 28 50 30 50 32.5C50 35 48.5 37 46 37H42" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M25 18C25 15 27 14 27 12" stroke={theme.accent} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M33 18C33 15 35 14 35 12" stroke={theme.accent} strokeWidth="2.4" strokeLinecap="round" />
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
          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-white/80 bg-black/25 px-2 py-0.5 rounded-full">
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
