"use client";

import React from "react";
import { type SeasonId } from "@/lib/seasonalEngine";

const PARTICLES = [
  { left: "4%", delay: "0s", duration: "4.1s", size: 24 },
  { left: "12%", delay: "0.35s", duration: "4.7s", size: 28 },
  { left: "21%", delay: "0.85s", duration: "3.9s", size: 22 },
  { left: "30%", delay: "0.2s", duration: "4.5s", size: 26 },
  { left: "39%", delay: "0.65s", duration: "4.2s", size: 24 },
  { left: "48%", delay: "0.1s", duration: "4.9s", size: 30 },
  { left: "57%", delay: "0.55s", duration: "4.0s", size: 24 },
  { left: "66%", delay: "0.95s", duration: "4.6s", size: 27 },
  { left: "75%", delay: "0.25s", duration: "4.3s", size: 23 },
  { left: "84%", delay: "0.75s", duration: "4.8s", size: 28 },
  { left: "92%", delay: "0.15s", duration: "4.4s", size: 25 },
  { left: "96%", delay: "0.5s", duration: "4.7s", size: 22 },
];

function ParticleShape({ seasonId, size }: { seasonId: SeasonId; size: number }) {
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

  if (seasonId === "criancas") {
    return (
      <svg width={size + 6} height={size + 8} viewBox="0 0 32 36" fill="none">
        <ellipse cx="14" cy="13" rx="8" ry="10" fill="#38BDF8" />
        <ellipse cx="11.5" cy="10" rx="2" ry="3.5" fill="#E0F2FE" />
        <path d="M14 23L12 26H16L14 23Z" fill="#0284C7" />
        <path d="M14 26C14 29 17 31 15 34" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
        <polygon
          points="25,4 26.5,7.5 30,8 27.3,10.5 28,14 25,12.2 22,14 22.7,10.5 20,8 23.5,7.5"
          fill="#FACC15"
        />
      </svg>
    );
  }

  if (seasonId === "pascoa") {
    return (
      <svg width={size + 4} height={size + 6} viewBox="0 0 28 32" fill="none">
        <ellipse cx="14" cy="18" rx="8.5" ry="11" fill="#F472B6" />
        <path d="M6.5 16H21.5" stroke="#FDE047" strokeWidth="2.5" />
        <path d="M7.5 21H20.5" stroke="#A7F3D0" strokeWidth="2.2" />
        <circle cx="11" cy="12" r="1.5" fill="#FFFFFF" />
        <circle cx="17" cy="12" r="1.5" fill="#FFFFFF" />
      </svg>
    );
  }

  if (seasonId === "junina") {
    return (
      <svg width={size + 6} height={size + 4} viewBox="0 0 32 28" fill="none">
        <path d="M2 5H30" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
        <polygon points="4,5 12,5 8,17" fill="#EF4444" />
        <polygon points="12,5 20,5 16,17" fill="#FACC15" />
        <polygon points="20,5 28,5 24,17" fill="#22C55E" />
      </svg>
    );
  }

  if (seasonId === "pais") {
    return (
      <svg width={size + 4} height={size + 4} viewBox="0 0 28 28" fill="none">
        <path d="M9 6H19V13C19 15.8 16.8 18 14 18C11.2 18 9 15.8 9 13V6Z" fill="#F59E0B" />
        <path d="M9 8H6C6 11 7.5 13 9 13M19 8H22C22 11 20.5 13 19 13" stroke="#D97706" strokeWidth="2" />
        <path d="M14 18V22M10 22H18" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (seasonId === "namorados") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
          fill="#FB7185"
          fillOpacity="0.95"
        />
      </svg>
    );
  }

  if (seasonId === "carnaval") {
    return (
      <svg width={size + 4} height={size + 4} viewBox="0 0 28 28" fill="none">
        <path d="M4 17L17 11L21 19L4 17Z" fill="#F59E0B" />
        <ellipse cx="19" cy="15" rx="3" ry="5" transform="rotate(-24 19 15)" fill="#FDE047" />
        <circle cx="24" cy="7" r="2.2" fill="#EC4899" />
        <rect x="23" y="19" width="4" height="2.2" rx="1" transform="rotate(25 23 19)" fill="#34D399" />
        <circle cx="13" cy="6" r="1.8" fill="#60A5FA" />
      </svg>
    );
  }

  if (seasonId === "maes") {
    return (
      <svg width={size + 2} height={size + 2} viewBox="0 0 28 28" fill="none">
        <path d="M14 20C9 20 6 17 7 14C10 15 12 17 14 20Z" fill="#16A34A" />
        <path d="M14 20C19 20 22 17 21 14C18 15 16 17 14 20Z" fill="#15803D" />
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

  return (
    <svg width={size + 4} height={size + 4} viewBox="0 0 28 28" fill="none">
      <path d="M14 4C14.5 2.5 16.5 2.5 17 4L15.5 7H12.5L14 4Z" fill="#16A34A" />
      <ellipse cx="14" cy="16" rx="9.5" ry="7.5" fill="#EA580C" />
      <ellipse cx="14" cy="16" rx="5.5" ry="7.5" fill="#F97316" />
      <polygon points="10.5,13 12.5,14.5 9.5,14.8" fill="#FEF08A" />
      <polygon points="17.5,13 15.5,14.5 18.5,14.8" fill="#FEF08A" />
      <path d="M10 18.5Q14 21 18 18.5" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CornerDecorations({ seasonId }: { seasonId: SeasonId }) {
  if (seasonId === "dezembro") {
    return (
      <>
        <div className="pointer-events-none fixed top-14 left-2 z-40 drop-shadow-xl -rotate-12">
          <svg width="84" height="84" viewBox="0 0 96 96" fill="none">
            <path d="M22 64C26 32 48 16 74 24C64 38 62 50 66 64H22Z" fill="#DC2626" />
            <circle cx="77" cy="25" r="8" fill="#FFFFFF" />
            <rect x="17" y="59" width="54" height="14" rx="7" fill="#FFFFFF" />
          </svg>
        </div>
        <div className="pointer-events-none fixed top-14 right-2 z-40 drop-shadow-xl rotate-12 scale-x-[-1]">
          <svg width="84" height="84" viewBox="0 0 96 96" fill="none">
            <path d="M22 64C26 32 48 16 74 24C64 38 62 50 66 64H22Z" fill="#DC2626" />
            <circle cx="77" cy="25" r="8" fill="#FFFFFF" />
            <rect x="17" y="59" width="54" height="14" rx="7" fill="#FFFFFF" />
          </svg>
        </div>
      </>
    );
  }

  if (seasonId === "criancas") {
    return (
      <>
        <div className="pointer-events-none fixed bottom-3 left-3 z-40 drop-shadow-xl">
          <svg width="96" height="104" viewBox="0 0 96 104" fill="none">
            <ellipse cx="28" cy="34" rx="16" ry="20" fill="#38BDF8" />
            <ellipse cx="56" cy="28" rx="17" ry="21" fill="#FACC15" />
            <ellipse cx="44" cy="50" rx="15" ry="19" fill="#F43F5E" />
            <path d="M28 54L44 96M56 49L44 96M44 69L44 96" stroke="#64748B" strokeWidth="2" />
          </svg>
        </div>
        <div className="pointer-events-none fixed bottom-3 right-3 z-40 drop-shadow-xl scale-x-[-1]">
          <svg width="96" height="104" viewBox="0 0 96 104" fill="none">
            <ellipse cx="28" cy="34" rx="16" ry="20" fill="#38BDF8" />
            <ellipse cx="56" cy="28" rx="17" ry="21" fill="#FACC15" />
            <ellipse cx="44" cy="50" rx="15" ry="19" fill="#F43F5E" />
            <path d="M28 54L44 96M56 49L44 96M44 69L44 96" stroke="#64748B" strokeWidth="2" />
          </svg>
        </div>
      </>
    );
  }

  if (seasonId === "pascoa") {
    return (
      <>
        <div className="pointer-events-none fixed bottom-3 left-3 z-40 drop-shadow-xl">
          <svg width="92" height="96" viewBox="0 0 92 96" fill="none">
            <ellipse cx="32" cy="24" rx="7" ry="18" transform="rotate(-12 32 24)" fill="#F9A8D4" />
            <ellipse cx="52" cy="24" rx="7" ry="18" transform="rotate(12 52 24)" fill="#F9A8D4" />
            <circle cx="42" cy="52" r="20" fill="#FFFFFF" />
            <circle cx="36" cy="48" r="2.5" fill="#18181B" />
            <circle cx="48" cy="48" r="2.5" fill="#18181B" />
            <circle cx="42" cy="54" r="3" fill="#EC4899" />
            <ellipse cx="66" cy="68" rx="13" ry="17" fill="#A855F7" />
          </svg>
        </div>
        <div className="pointer-events-none fixed bottom-3 right-3 z-40 drop-shadow-xl scale-x-[-1]">
          <svg width="92" height="96" viewBox="0 0 92 96" fill="none">
            <ellipse cx="32" cy="24" rx="7" ry="18" transform="rotate(-12 32 24)" fill="#F9A8D4" />
            <ellipse cx="52" cy="24" rx="7" ry="18" transform="rotate(12 52 24)" fill="#F9A8D4" />
            <circle cx="42" cy="52" r="20" fill="#FFFFFF" />
            <circle cx="36" cy="48" r="2.5" fill="#18181B" />
            <circle cx="48" cy="48" r="2.5" fill="#18181B" />
            <circle cx="42" cy="54" r="3" fill="#EC4899" />
            <ellipse cx="66" cy="68" rx="13" ry="17" fill="#A855F7" />
          </svg>
        </div>
      </>
    );
  }

  if (seasonId === "junina") {
    return (
      <>
        <div className="pointer-events-none fixed top-14 left-0 z-40 drop-shadow-md">
          <svg width="140" height="72" viewBox="0 0 140 72" fill="none">
            <path d="M0 10Q70 34 140 6" stroke="#78350F" strokeWidth="2.5" />
            <polygon points="10,13 32,18 19,44" fill="#EF4444" />
            <polygon points="36,19 58,22 46,48" fill="#FACC15" />
            <polygon points="62,22 84,21 73,47" fill="#22C55E" />
            <polygon points="88,20 110,16 101,42" fill="#3B82F6" />
          </svg>
        </div>
        <div className="pointer-events-none fixed top-14 right-0 z-40 drop-shadow-md scale-x-[-1]">
          <svg width="140" height="72" viewBox="0 0 140 72" fill="none">
            <path d="M0 10Q70 34 140 6" stroke="#78350F" strokeWidth="2.5" />
            <polygon points="10,13 32,18 19,44" fill="#EF4444" />
            <polygon points="36,19 58,22 46,48" fill="#FACC15" />
            <polygon points="62,22 84,21 73,47" fill="#22C55E" />
            <polygon points="88,20 110,16 101,42" fill="#3B82F6" />
          </svg>
        </div>
      </>
    );
  }

  if (seasonId === "pais") {
    return (
      <>
        <div className="pointer-events-none fixed bottom-4 left-4 z-40 drop-shadow-xl">
          <svg width="86" height="86" viewBox="0 0 86 86" fill="none">
            <path d="M24 16H62V40C62 51 53.5 59 43 59C32.5 59 24 51 24 40V16Z" fill="#F59E0B" />
            <path d="M24 22H14C14 33 19 40 24 40M62 22H72C72 33 67 40 62 40" stroke="#D97706" strokeWidth="4" />
            <path d="M43 59V72M30 72H56" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
        <div className="pointer-events-none fixed bottom-4 right-4 z-40 drop-shadow-xl scale-x-[-1]">
          <svg width="86" height="86" viewBox="0 0 86 86" fill="none">
            <path d="M24 16H62V40C62 51 53.5 59 43 59C32.5 59 24 51 24 40V16Z" fill="#F59E0B" />
            <path d="M24 22H14C14 33 19 40 24 40M62 22H72C72 33 67 40 62 40" stroke="#D97706" strokeWidth="4" />
            <path d="M43 59V72M30 72H56" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
      </>
    );
  }

  if (seasonId === "halloween") {
    return (
      <>
        <div className="pointer-events-none fixed top-14 left-0 z-40 opacity-85">
          <svg width="130" height="130" viewBox="0 0 130 130" fill="none">
            <path d="M0 0L125 0M0 0L110 55M0 0L80 95M0 0L40 118M0 0L0 125" stroke="#E4E4E7" strokeWidth="1.6" />
            <path d="M35 0C32 18 20 30 0 35" stroke="#E4E4E7" strokeWidth="1.4" />
            <path d="M68 0C62 34 38 58 0 68" stroke="#E4E4E7" strokeWidth="1.4" />
            <path d="M102 0C92 52 56 88 0 102" stroke="#E4E4E7" strokeWidth="1.4" />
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

export function SeasonalAtmosphere({ seasonId }: { seasonId: SeasonId }) {
  if (seasonId === "default") return null;

  return (
    <>
      <style jsx global>{`
        @keyframes comerForaSeasonalDropOnce {
          0% {
            transform: translateY(-40px) translateX(0px) rotate(0deg);
            opacity: 0;
          }
          12% {
            opacity: 0.95;
          }
          55% {
            transform: translateY(52vh) translateX(16px) rotate(180deg);
            opacity: 0.9;
          }
          92% {
            opacity: 0.65;
          }
          100% {
            transform: translateY(105vh) translateX(-12px) rotate(360deg);
            opacity: 0;
          }
        }
        .cf-seasonal-particle-once {
          position: fixed;
          top: -40px;
          opacity: 0;
          animation-name: comerForaSeasonalDropOnce;
          animation-timing-function: ease-in-out;
          animation-iteration-count: 1;
          animation-fill-mode: forwards;
        }
      `}</style>

      <CornerDecorations seasonId={seasonId} />

      <div
        key={seasonId}
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
        aria-hidden="true"
      >
        {PARTICLES.map((p, idx) => (
          <div
            key={`${seasonId}-${idx}`}
            className="cf-seasonal-particle-once"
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
    </>
  );
}
