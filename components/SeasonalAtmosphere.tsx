"use client";

import React from "react";
import { SEASONS, type SeasonId } from "@/lib/seasonalEngine";

const PARTICLES = [
  { left: "4%", delay: "0s", duration: "9s", size: 22 },
  { left: "12%", delay: "2.1s", duration: "11s", size: 26 },
  { left: "21%", delay: "4.2s", duration: "8.5s", size: 20 },
  { left: "30%", delay: "1.3s", duration: "10.5s", size: 24 },
  { left: "39%", delay: "3.5s", duration: "9.5s", size: 22 },
  { left: "48%", delay: "0.7s", duration: "12s", size: 28 },
  { left: "57%", delay: "2.8s", duration: "8.8s", size: 22 },
  { left: "66%", delay: "4.8s", duration: "11.2s", size: 25 },
  { left: "75%", delay: "1.9s", duration: "9.2s", size: 21 },
  { left: "84%", delay: "3.1s", duration: "10.8s", size: 26 },
  { left: "92%", delay: "0.4s", duration: "9.7s", size: 23 },
  { left: "96%", delay: "2.5s", duration: "11.5s", size: 20 },
];

function ParticleShape({ seasonId, size }: { seasonId: SeasonId; size: number }) {
  // Dezembro: Flocos de Neve
  if (seasonId === "dezembro") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
          stroke="#BAE6FD"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.6" fill="#FFFFFF" />
      </svg>
    );
  }

  // Junho (Namorados): Corações
  if (seasonId === "namorados") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
          fill="#FB7185"
          fillOpacity="0.9"
        />
      </svg>
    );
  }

  // Fevereiro (Carnaval): Trombeta com Confete
  if (seasonId === "carnaval") {
    return (
      <svg width={size + 4} height={size + 4} viewBox="0 0 28 28" fill="none">
        {/* Trombeta dourada */}
        <path d="M4 17L17 11L21 19L4 17Z" fill="#F59E0B" />
        <ellipse cx="19" cy="15" rx="3" ry="5" transform="rotate(-24 19 15)" fill="#FDE047" />
        {/* Confetes coloridos */}
        <circle cx="24" cy="7" r="2.2" fill="#EC4899" />
        <rect x="23" y="19" width="4" height="2.2" rx="1" transform="rotate(25 23 19)" fill="#34D399" />
        <circle cx="13" cy="6" r="1.8" fill="#60A5FA" />
      </svg>
    );
  }

  // Maio (Dia das Mães): Rosas Vermelhas
  if (seasonId === "maes") {
    return (
      <svg width={size + 2} height={size + 2} viewBox="0 0 28 28" fill="none">
        {/* Folhas verdes */}
        <path d="M14 20C9 20 6 17 7 14C10 15 12 17 14 20Z" fill="#16A34A" />
        <path d="M14 20C19 20 22 17 21 14C18 15 16 17 14 20Z" fill="#15803D" />
        {/* Pétalas da rosa vermelha */}
        <circle cx="14" cy="12" r="6.5" fill="#BE123C" />
        <path
          d="M10 11C10 8.5 18 8.5 18 11C18 14 14 16 14 16C14 16 10 14 10 11Z"
          fill="#E11D48"
        />
        <path
          d="M12 10.5C12 9.2 16 9.2 16 10.5C16 12 14 13 14 13C14 13 12 12 12 10.5Z"
          fill="#FDA4AF"
        />
      </svg>
    );
  }

  // Outubro (Halloween): Abóboras
  return (
    <svg width={size + 4} height={size + 4} viewBox="0 0 28 28" fill="none">
      {/* Talo verde */}
      <path d="M14 4C14.5 2.5 16.5 2.5 17 4L15.5 7H12.5L14 4Z" fill="#16A34A" />
      {/* Corpo da abóbora */}
      <ellipse cx="14" cy="16" rx="9.5" ry="7.5" fill="#EA580C" />
      <ellipse cx="14" cy="16" rx="5.5" ry="7.5" fill="#F97316" />
      {/* Olhos e boca iluminados */}
      <polygon points="10.5,13 12.5,14.5 9.5,14.8" fill="#FEF08A" />
      <polygon points="17.5,13 15.5,14.5 18.5,14.8" fill="#FEF08A" />
      <path d="M10 18.5Q14 21 18 18.5" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CornerDecorations({ seasonId }: { seasonId: SeasonId }) {
  // Dezembro: Gorro de Papai Noel nos cantos superiores
  if (seasonId === "dezembro") {
    return (
      <>
        <div className="pointer-events-none fixed top-14 left-2 z-40 drop-shadow-xl -rotate-12">
          <svg width="88" height="88" viewBox="0 0 96 96" fill="none">
            <path d="M22 64C26 32 48 16 74 24C64 38 62 50 66 64H22Z" fill="#DC2626" />
            <circle cx="77" cy="25" r="8" fill="#FFFFFF" />
            <rect x="17" y="59" width="54" height="14" rx="7" fill="#FFFFFF" />
          </svg>
        </div>
        <div className="pointer-events-none fixed top-14 right-2 z-40 drop-shadow-xl rotate-12 scale-x-[-1]">
          <svg width="88" height="88" viewBox="0 0 96 96" fill="none">
            <path d="M22 64C26 32 48 16 74 24C64 38 62 50 66 64H22Z" fill="#DC2626" />
            <circle cx="77" cy="25" r="8" fill="#FFFFFF" />
            <rect x="17" y="59" width="54" height="14" rx="7" fill="#FFFFFF" />
          </svg>
        </div>
      </>
    );
  }

  // Outubro: Teias de aranha nos cantos superiores com aranha pendurada
  if (seasonId === "halloween") {
    return (
      <>
        <div className="pointer-events-none fixed top-14 left-0 z-40 opacity-85">
          <svg width="130" height="130" viewBox="0 0 130 130" fill="none">
            <path d="M0 0L125 0M0 0L110 55M0 0L80 95M0 0L40 118M0 0L0 125" stroke="#E4E4E7" strokeWidth="1.6" />
            <path d="M35 0C32 18 20 30 0 35" stroke="#E4E4E7" strokeWidth="1.4" />
            <path d="M68 0C62 34 38 58 0 68" stroke="#E4E4E7" strokeWidth="1.4" />
            <path d="M102 0C92 52 56 88 0 102" stroke="#E4E4E7" strokeWidth="1.4" />
            {/* Fio e aranha */}
            <line x1="72" y1="42" x2="72" y2="86" stroke="#D4D4D8" strokeWidth="1.2" />
            <circle cx="72" cy="91" r="6" fill="#18181B" />
            <path d="M64 88L72 91L80 88M63 92L72 92L81 92M65 96L72 93L79 96" stroke="#18181B" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="pointer-events-none fixed top-14 right-0 z-40 opacity-85 scale-x-[-1]">
          <svg width="130" height="130" viewBox="0 0 130 130" fill="none">
            <path d="M0 0L125 0M0 0L110 55M0 0L80 95M0 0L40 118M0 0L0 125" stroke="#E4E4E7" strokeWidth="1.6" />
            <path d="M35 0C32 18 20 30 0 35" stroke="#E4E4E7" strokeWidth="1.4" />
            <path d="M68 0C62 34 38 58 0 68" stroke="#E4E4E7" strokeWidth="1.4" />
            <path d="M102 0C92 52 56 88 0 102" stroke="#E4E4E7" strokeWidth="1.4" />
          </svg>
        </div>
      </>
    );
  }

  // Junho (Dia dos Namorados): Corações nos cantos da página
  if (seasonId === "namorados") {
    return (
      <>
        <div className="pointer-events-none fixed bottom-4 left-4 z-40 drop-shadow-lg">
          <svg width="86" height="86" viewBox="0 0 86 86" fill="none">
            <path
              d="M34 66L30 62.5C16 49.8 7 41.6 7 31.5C7 23.3 13.4 17 21.5 17C26.1 17 30.5 19.1 34 22.5C37.5 19.1 41.9 17 46.5 17C54.6 17 61 23.3 61 31.5C61 41.6 52 49.8 38 62.5L34 66Z"
              fill="#E11D48"
            />
            <path
              d="M60 46L57.8 44C50 37 45 32.5 45 27C45 22.5 48.5 19 53 19C55.5 19 58 20.2 60 22C62 20.2 64.5 19 67 19C71.5 19 75 22.5 75 27C75 32.5 70 37 62.2 44L60 46Z"
              fill="#FB7185"
            />
          </svg>
        </div>
        <div className="pointer-events-none fixed bottom-4 right-4 z-40 drop-shadow-lg scale-x-[-1]">
          <svg width="86" height="86" viewBox="0 0 86 86" fill="none">
            <path
              d="M34 66L30 62.5C16 49.8 7 41.6 7 31.5C7 23.3 13.4 17 21.5 17C26.1 17 30.5 19.1 34 22.5C37.5 19.1 41.9 17 46.5 17C54.6 17 61 23.3 61 31.5C61 41.6 52 49.8 38 62.5L34 66Z"
              fill="#E11D48"
            />
            <path
              d="M60 46L57.8 44C50 37 45 32.5 45 27C45 22.5 48.5 19 53 19C55.5 19 58 20.2 60 22C62 20.2 64.5 19 67 19C71.5 19 75 22.5 75 27C75 32.5 70 37 62.2 44L60 46Z"
              fill="#FB7185"
            />
          </svg>
        </div>
      </>
    );
  }

  // Maio (Dia das Mães): Rosas Vermelhas & Corações nos cantos
  if (seasonId === "maes") {
    return (
      <>
        <div className="pointer-events-none fixed bottom-4 left-4 z-40 drop-shadow-lg">
          <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
            <path d="M46 72C26 72 16 60 20 48C32 52 40 60 46 72Z" fill="#16A34A" />
            <path d="M46 72C66 72 76 60 72 48C60 52 52 60 46 72Z" fill="#15803D" />
            <circle cx="34" cy="44" r="16" fill="#BE123C" />
            <circle cx="56" cy="44" r="16" fill="#E11D48" />
            <circle cx="45" cy="34" r="17" fill="#F43F5E" />
            <path d="M36 32C36 26 54 26 54 32C54 40 45 45 45 45C45 45 36 40 36 32Z" fill="#FDA4AF" />
          </svg>
        </div>
        <div className="pointer-events-none fixed bottom-4 right-4 z-40 drop-shadow-lg scale-x-[-1]">
          <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
            <path d="M46 72C26 72 16 60 20 48C32 52 40 60 46 72Z" fill="#16A34A" />
            <path d="M46 72C66 72 76 60 72 48C60 52 52 60 46 72Z" fill="#15803D" />
            <circle cx="34" cy="44" r="16" fill="#BE123C" />
            <circle cx="56" cy="44" r="16" fill="#E11D48" />
            <circle cx="45" cy="34" r="17" fill="#F43F5E" />
            <path d="M36 32C36 26 54 26 54 32C54 40 45 45 45 45C45 45 36 40 36 32Z" fill="#FDA4AF" />
          </svg>
        </div>
      </>
    );
  }

  // Fevereiro (Carnaval): Trombeta dourada e confetes nos cantos
  if (seasonId === "carnaval") {
    return (
      <>
        <div className="pointer-events-none fixed bottom-4 left-4 z-40 drop-shadow-lg">
          <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
            <path d="M14 66L54 34L68 58L14 66Z" fill="#F59E0B" />
            <ellipse cx="61" cy="46" rx="9" ry="16" transform="rotate(-30 61 46)" fill="#FDE047" />
            <circle cx="76" cy="24" r="5" fill="#EC4899" />
            <circle cx="46" cy="20" r="4" fill="#34D399" />
            <rect x="70" y="64" width="12" height="5" rx="2.5" transform="rotate(20 70 64)" fill="#60A5FA" />
          </svg>
        </div>
        <div className="pointer-events-none fixed bottom-4 right-4 z-40 drop-shadow-lg scale-x-[-1]">
          <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
            <path d="M14 66L54 34L68 58L14 66Z" fill="#F59E0B" />
            <ellipse cx="61" cy="46" rx="9" ry="16" transform="rotate(-30 61 46)" fill="#FDE047" />
            <circle cx="76" cy="24" r="5" fill="#EC4899" />
            <circle cx="46" cy="20" r="4" fill="#34D399" />
            <rect x="70" y="64" width="12" height="5" rx="2.5" transform="rotate(20 70 64)" fill="#60A5FA" />
          </svg>
        </div>
      </>
    );
  }

  return null;
}

export function SeasonalAtmosphere({
  seasonId,
  onReset,
}: {
  seasonId: SeasonId;
  onReset: () => void;
}) {
  if (seasonId === "default") return null;

  const config = SEASONS[seasonId];

  return (
    <>
      <style jsx global>{`
        @keyframes comerForaSeasonalDrift {
          0% {
            transform: translateY(-40px) translateX(0px) rotate(0deg);
            opacity: 0;
          }
          12% {
            opacity: 0.95;
          }
          50% {
            transform: translateY(48vh) translateX(18px) rotate(180deg);
          }
          88% {
            opacity: 0.9;
          }
          100% {
            transform: translateY(105vh) translateX(-14px) rotate(360deg);
            opacity: 0;
          }
        }
        .cf-seasonal-particle {
          position: fixed;
          top: -36px;
          animation-name: comerForaSeasonalDrift;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>

      <CornerDecorations seasonId={seasonId} />

      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <div
            key={idx}
            className="cf-seasonal-particle"
            style={{
              left: p.left,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          >
            <ParticleShape seasonId={seasonId} size={p.size} />
          </div>
        ))}
      </div>

      <div className="bg-zinc-950 text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: config.accentHex }}
            />
            <span className="font-extrabold">{config.particleLabel}</span>
            <span className="hidden sm:inline text-zinc-400">
              • Visual adaptado para {config.monthLabel} ({config.label})
            </span>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] font-extrabold bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full transition cursor-pointer"
          >
            Voltar ao visual padrão
          </button>
        </div>
      </div>
    </>
  );
}
