"use client";

import React from "react";
import {
  Droplets,
  Flame,
  HeartPulse,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import {
  MapLayer,
  MerchantPromo,
  OwnerId,
  RunnerFriend,
  TerritoryZone,
} from "@/types/paola";

interface TerritoryMapProps {
  zones: TerritoryZone[];
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  merchants: MerchantPromo[];
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string) => void;
  layer: MapLayer;
  onChangeLayer?: (layer: MapLayer) => void;
  showLayerChips?: boolean;
  // Live run overlays
  isRunning?: boolean;
  runnerPosition?: [number, number] | null;
  trailPoints?: [number, number][];
  activeCaptureZoneId?: string | null;
  activeCaptureProgress?: number;
  compact?: boolean;
}

function getOwnerColor(
  ownerId: OwnerId,
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>
): string {
  if (ownerId === "neutral") return "#64748B";
  return runners[ownerId]?.color ?? "#64748B";
}

export default function TerritoryMap({
  zones,
  runners,
  merchants,
  selectedZoneId,
  onSelectZone,
  layer,
  onChangeLayer,
  showLayerChips = true,
  isRunning = false,
  runnerPosition = null,
  trailPoints = [],
  activeCaptureZoneId = null,
  activeCaptureProgress = 0,
  compact = false,
}: TerritoryMapProps) {
  const trailPolyline = trailPoints.map((p) => `${p[0]},${p[1]}`).join(" ");

  const layerOptions: { id: MapLayer; label: string }[] = [
    { id: "all", label: "All Layers" },
    { id: "turf", label: "Turf War" },
    { id: "merchants", label: "Merchants" },
    { id: "wellbeing", label: "Wellbeing" },
  ];

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0D1422] shadow-inner">
      {/* Top Floating Layer Filter Chips */}
      {showLayerChips && onChangeLayer && (
        <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {layerOptions.map((opt) => {
            const active = layer === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLayer(opt.id)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border transition cursor-pointer ${
                  active
                    ? "bg-[#FC4C02] text-white border-[#FC4C02] shadow-[0_2px_12px_rgba(252,76,2,0.45)]"
                    : "bg-[#0B0F17]/80 text-slate-300 border-white/10 hover:bg-[#141D2F]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive City & Park Territory SVG */}
      <svg
        viewBox="0 0 440 460"
        className={`w-full block select-none ${
          compact ? "h-[245px]" : "h-[365px]"
        }`}
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="mapGlow" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#1A2942" />
            <stop offset="100%" stopColor="#090E18" />
          </radialGradient>
          <filter id="neonTrail" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Base urban terrain */}
        <rect x="0" y="0" width="440" height="460" fill="url(#mapGlow)" />

        {/* Subtle city grid & park contours */}
        <g stroke="#1E293B" strokeWidth="1" opacity="0.5">
          <line x1="0" y1="88" x2="440" y2="88" />
          <line x1="0" y1="196" x2="440" y2="196" />
          <line x1="0" y1="308" x2="440" y2="308" />
          <line x1="0" y1="398" x2="440" y2="398" />
          <line x1="92" y1="0" x2="92" y2="460" />
          <line x1="218" y1="0" x2="218" y2="460" />
          <line x1="350" y1="0" x2="350" y2="460" />
        </g>

        {/* Park green canopy patches */}
        <ellipse
          cx="220"
          cy="195"
          rx="72"
          ry="44"
          fill="#0F2D27"
          opacity="0.7"
        />
        <ellipse
          cx="344"
          cy="90"
          rx="52"
          ry="36"
          fill="#0F2922"
          opacity="0.65"
        />

        {/* River of Life waterway */}
        <path
          d="M 10,240 Q 115,210 185,268 T 330,340 T 435,380"
          fill="none"
          stroke="#134E6F"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M 10,240 Q 115,210 185,268 T 330,340 T 435,380"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeDasharray="5 6"
          opacity="0.35"
        />

        {/* Major running avenues */}
        <g stroke="#293548" strokeWidth="3.5" strokeLinecap="round" opacity="0.65">
          <path d="M 24,148 L 416,152" />
          <path d="M 24,264 L 416,270" />
          <path d="M 162,24 L 148,255 L 166,442" />
          <path d="M 285,24 L 276,142 L 290,262 L 275,442" />
        </g>

        {/* Territory Zone Polygons */}
        {zones.map((zone) => {
          const color = getOwnerColor(zone.ownerId, runners);
          const isSelected = selectedZoneId === zone.id;
          const isCapturing = activeCaptureZoneId === zone.id;
          const fillOpacity =
            layer === "merchants" || layer === "wellbeing"
              ? 0.14
              : zone.ownerId === "neutral"
              ? 0.18
              : 0.28;

          return (
            <g
              key={zone.id}
              onClick={() => onSelectZone(zone.id)}
              className="cursor-pointer group"
            >
              <polygon
                points={zone.points}
                fill={color}
                fillOpacity={isSelected ? fillOpacity + 0.16 : fillOpacity}
                stroke={isCapturing ? "#FFFFFF" : color}
                strokeWidth={isSelected || isCapturing ? 2.6 : 1.4}
                strokeDasharray={
                  zone.contested && !isCapturing ? "5 4" : undefined
                }
                className="transition-all duration-300"
              />

              {/* Zone center label */}
              <g transform={`translate(${zone.center[0]}, ${zone.center[1]})`}>
                {/* Capture progress ring when capturing */}
                {isCapturing && (
                  <>
                    <circle
                      r="22"
                      fill="none"
                      stroke="#FC4C02"
                      strokeWidth="2"
                      opacity="0.45"
                      className="animate-pulse-ring"
                    />
                    <circle
                      r="17"
                      fill="#0B0F17"
                      fillOpacity="0.88"
                      stroke="#334155"
                      strokeWidth="3"
                    />
                    <circle
                      r="17"
                      fill="none"
                      stroke="#FC4C02"
                      strokeWidth="3"
                      strokeDasharray={`${(activeCaptureProgress / 100) * 107} 107`}
                      transform="rotate(-90)"
                      strokeLinecap="round"
                    />
                    <text
                      y="3"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {Math.round(activeCaptureProgress)}%
                    </text>
                  </>
                )}

                {!isCapturing && (
                  <>
                    <rect
                      x="-46"
                      y="-11"
                      width="92"
                      height="22"
                      rx="11"
                      fill="#0B0F17"
                      fillOpacity={isSelected ? "0.94" : "0.78"}
                      stroke={color}
                      strokeOpacity={isSelected ? "0.95" : "0.5"}
                      strokeWidth="1"
                    />
                    <circle cx="-35" cy="0" r="3.5" fill={color} />
                    <text
                      x="4"
                      y="3.2"
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="8.3"
                      fontWeight="700"
                    >
                      {zone.name.length > 14
                        ? `${zone.name.slice(0, 13)}…`
                        : zone.name}
                    </text>
                    {zone.contested && (
                      <g transform="translate(38, -10)">
                        <circle r="6" fill="#EF4444" />
                        <text
                          y="2.8"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="7"
                          fontWeight="800"
                        >
                          !
                        </text>
                      </g>
                    )}
                  </>
                )}
              </g>
            </g>
          );
        })}

        {/* Wellbeing Checkpoints (Hydration / AED / Stretch / Crew) */}
        {(layer === "all" || layer === "wellbeing") &&
          zones
            .filter((z) => z.wellbeingStop)
            .map((zone) => (
              <g
                key={`wb-${zone.id}`}
                transform={`translate(${zone.center[0] - 32}, ${
                  zone.center[1] + 22
                })`}
                onClick={() => onSelectZone(zone.id)}
                className="cursor-pointer"
              >
                <circle
                  r="9"
                  fill="#0B1F1E"
                  stroke="#10B981"
                  strokeWidth="1.5"
                />
                <text
                  y="3"
                  textAnchor="middle"
                  fill="#34D399"
                  fontSize="8.5"
                  fontWeight="800"
                >
                  {zone.wellbeingStop?.kind === "hydration"
                    ? "💧"
                    : zone.wellbeingStop?.kind === "aed"
                    ? "+"
                    : "♥"}
                </text>
              </g>
            ))}

        {/* Merchant Shop Pins */}
        {(layer === "all" || layer === "merchants") &&
          merchants.map((merchant) => (
            <g
              key={`mp-${merchant.id}`}
              transform={`translate(${merchant.coordinates[0]}, ${merchant.coordinates[1]})`}
              onClick={() => onSelectZone(merchant.zoneId)}
              className="cursor-pointer"
            >
              <rect
                x="-12"
                y="-12"
                width="24"
                height="24"
                rx="8"
                fill="#111827"
                stroke={merchant.accentColor}
                strokeWidth="1.6"
              />
              <text
                y="3"
                textAnchor="middle"
                fill={merchant.accentColor}
                fontSize="9"
                fontWeight="800"
              >
                %
              </text>
            </g>
          ))}

        {/* Live GPS Breadcrumb Route Trail */}
        {trailPoints.length > 1 && (
          <polyline
            points={trailPolyline}
            fill="none"
            stroke="#FC4C02"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#neonTrail)"
          />
        )}

        {/* Live Runner Position Beacon */}
        {runnerPosition && (
          <g transform={`translate(${runnerPosition[0]}, ${runnerPosition[1]})`}>
            <circle
              r="14"
              fill="#FC4C02"
              fillOpacity="0.28"
              className={isRunning ? "animate-pulse-ring" : ""}
            />
            <circle
              r="7"
              fill="#FC4C02"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          </g>
        )}
      </svg>

      {/* Bottom Legend Strip */}
      <div className="px-3 py-2 bg-[#090D16]/95 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
          <span className="inline-flex items-center gap-1 text-slate-200 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#FC4C02]" />
            You ({zones.filter((z) => z.ownerId === "you").length})
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#00C2A8]" />
            Marcus ({zones.filter((z) => z.ownerId === "marcus").length})
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#818CF8]" />
            Aisha ({zones.filter((z) => z.ownerId === "aisha").length})
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#64748B]" />
            Open ({zones.filter((z) => z.ownerId === "neutral").length})
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0 pl-2">
          <span className="inline-flex items-center gap-0.5 text-emerald-400">
            <HeartPulse className="w-3 h-3" /> Care
          </span>
          <span className="inline-flex items-center gap-0.5 text-amber-400">
            <ShoppingBag className="w-3 h-3" /> Shop
          </span>
        </div>
      </div>
    </div>
  );
}

export function ZoneInspectorCard({
  zone,
  runners,
  merchant,
  onStartCaptureRun,
  onViewMerchant,
  onClose,
}: {
  zone: TerritoryZone;
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  merchant?: MerchantPromo;
  onStartCaptureRun: (zone: TerritoryZone) => void;
  onViewMerchant: (merchant: MerchantPromo) => void;
  onClose: () => void;
}) {
  const ownerName =
    zone.ownerId === "neutral"
      ? "Unclaimed Turf"
      : runners[zone.ownerId]?.name ?? "Runner";
  const ownerColor = getOwnerColor(zone.ownerId, runners);
  const isYours = zone.ownerId === "you";

  return (
    <div className="rounded-3xl border border-white/15 bg-[#121A2B]/95 backdrop-blur-xl p-4 shadow-2xl space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: ownerColor }}
            />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {zone.district} · +{zone.pointsValue} Turf Pts
            </span>
          </div>
          <h3 className="text-base font-bold text-white mt-0.5">{zone.name}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg bg-white/5 cursor-pointer"
        >
          Close
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-white/5 px-2.5 py-2 border border-white/5">
          <div className="text-[10px] text-slate-400">Holder</div>
          <div className="text-xs font-bold text-white truncate mt-0.5">
            {ownerName}
          </div>
        </div>
        <div className="rounded-2xl bg-white/5 px-2.5 py-2 border border-white/5">
          <div className="text-[10px] text-slate-400">Target Pace</div>
          <div className="text-xs font-mono font-bold text-[#00C2A8] mt-0.5">
            {zone.requiredPace}
          </div>
        </div>
        <div className="rounded-2xl bg-white/5 px-2.5 py-2 border border-white/5">
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <Shield className="w-3 h-3" /> Shield
          </div>
          <div className="text-xs font-bold text-slate-200 mt-0.5">
            {zone.defenseHoursLeft > 0 ? `${zone.defenseHoursLeft}h left` : "Open"}
          </div>
        </div>
      </div>

      {zone.wellbeingStop && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2">
          {zone.wellbeingStop.kind === "hydration" ? (
            <Droplets className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : zone.wellbeingStop.kind === "club" ? (
            <Users className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
              Community Wellbeing Checkpoint
            </div>
            <div className="text-xs text-slate-100 truncate">
              {zone.wellbeingStop.label}
            </div>
          </div>
        </div>
      )}

      {merchant && (
        <button
          type="button"
          onClick={() => onViewMerchant(merchant)}
          className="w-full flex items-center justify-between gap-2 rounded-2xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/25 px-3 py-2 text-left transition cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-amber-300 uppercase">
                Merchant Turf Perk · {merchant.discountBadge}
              </div>
              <div className="text-xs font-semibold text-white truncate">
                {merchant.shopName}: {merchant.productTitle}
              </div>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
        </button>
      )}

      <button
        type="button"
        onClick={() => onStartCaptureRun(zone)}
        className="w-full py-2.5 rounded-2xl bg-[#FC4C02] hover:bg-[#ff5b17] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(252,76,2,0.38)] transition cursor-pointer"
      >
        {isYours ? (
          <>
            <Shield className="w-4 h-4" />
            Run & Extend Zone Defense
          </>
        ) : zone.ownerId === "neutral" ? (
          <>
            <Flame className="w-4 h-4" />
            Run to Claim This Territory
          </>
        ) : (
          <>
            <Swords className="w-4 h-4" />
            Battle {ownerName.split(" ")[0]} for This Turf
          </>
        )}
      </button>
    </div>
  );
}
