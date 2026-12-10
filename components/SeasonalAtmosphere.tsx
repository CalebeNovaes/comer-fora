"use client";

import React from "react";
import { SEASONS, type SeasonId } from "@/lib/seasonalEngine";

const PARTICLES = [
  { left: "4%", delay: "0s", duration: "9s", size: 16 },
  { left: "12%", delay: "2.1s", duration: "11s", size: 20 },
  { left: "21%", delay: "4.2s", duration: "8.5s", size: 14 },
  { left: "30%", delay: "1.3s", duration: "10.5s", size: 18 },
  { left: "39%", delay: "3.5s", duration: "9.5s", size: 15 },
  { left: "48%", delay: "0.7s", duration: "12s", size: 22 },
  { left: "57%", delay: "2.8s", duration: "8.8s", size: 16 },
  { left: "66%", delay: "4.8s", duration: "11.2s", size: 19 },
  { left: "75%", delay: "1.9s", duration: "9.2s", size: 15 },
  { left: "84%", delay: "3.1s", duration: "10.8s", size: 20 },
  { left: "92%", delay: "0.4s", duration: "9.7s", size: 17 },
  { left: "97%", delay: "2.5s", duration: "11.5s", size: 14 },
];

function ParticleShape({ seasonId, size }: { seasonId: SeasonId; size: number }) {
  if (seasonId === "dezembro") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
          stroke="#BAE6FD"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.5" fill="#FFFFFF" />
      </svg>
    );
  }

  if (seasonId === "namorados") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
          fill="#FB7185"
          fillOpacity="0.85"
        />
      </svg>
    );
  }

  if (seasonId === "carnaval") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="4" y="6" width="14" height="7" rx="3" transform="rotate(-18 4 6)" fill="#FBBF24" />
        <circle cx="16" cy="16" r="4" fill="#34D399" />
      </svg>
    );
  }

  if (seasonId === "maes") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3C16.5 6.5 18.5 11.5 15.5 16.5C13.5 19.5 9.5 20 7.5 17C5 13 7.5 7 12 3Z"
          fill="#F59E0B"
          fillOpacity="0.75"
        />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2L14.8 8.5L22 9.3L16.5 14L18.2 21L12 17.3L5.8 21L7.5 14L2 9.3L9.2 8.5L12 2Z"
        fill="#C084FC"
        fillOpacity="0.8"
      />
    </svg>
  );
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
            opacity: 0.9;
          }
          50% {
            transform: translateY(48vh) translateX(18px) rotate(180deg);
          }
          88% {
            opacity: 0.85;
          }
          100% {
            transform: translateY(105vh) translateX(-14px) rotate(360deg);
            opacity: 0;
          }
        }
        .cf-seasonal-particle {
          position: fixed;
          top: -32px;
          animation-name: comerForaSeasonalDrift;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>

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
