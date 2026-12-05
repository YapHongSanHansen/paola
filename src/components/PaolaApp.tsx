"use client";

import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  HeartPulse,
  Home,
  LocateFixed,
  LocateOff,
  Newspaper,
  Play,
  ShoppingBag,
  Trophy,
} from "lucide-react";
import IPhone16ProMaxShell from "@/components/IPhone16ProMaxShell";
import PlayMap from "@/components/PlayMap";
import RunSheet from "@/components/RunSheet";
import FeedTab from "@/components/FeedTab";
import LeaderboardTab from "@/components/LeaderboardTab";
import MerchantsTab from "@/components/MerchantsTab";
import WellbeingModal from "@/components/WellbeingModal";
import PostRunSummaryModal from "@/components/PostRunSummaryModal";
import {
  INITIAL_ACTIVITIES,
  INITIAL_MERCHANTS,
  INITIAL_ZONES,
  RUNNER_PROFILES,
  TURF_EVENTS,
  WELLBEING_SERVICES,
} from "@/data/mockData";
import {
  APU_CENTER,
  APU_RADIUS_KM,
  LatLng,
  areaKm2,
  centroid,
  distanceKm,
  isInside,
} from "@/data/apuPlayArea";
import {
  DEMO_RUN_LOOP,
  INITIAL_TERRITORIES,
  RunnerId,
  Territory,
} from "@/data/territories";
import { LocationState, useGeolocation } from "@/hooks/useGeolocation";
import { findClosedLoop, pointAlongLoop } from "@/lib/loopCapture";
import { MerchantPromo, RunActivity, RunnerFriend, TurfEvent } from "@/types/paola";

type Section = "home" | "feed" | "leaderboard" | "shops";

interface ActiveRun {
  source: "gps" | "demo";
  paused: boolean;
  seconds: number;
  distanceKm: number;
  trail: LatLng[];
  /** Trail index after the last capture; only later points can close a new loop. */
  loopStart: number;
  demoMeters: number;
  captured: { name: string; areaKm2: number }[];
}

interface RunSummary {
  distanceKm: number;
  durationSec: number;
  paceStr: string;
  avgHr: number;
  capturedZones: string[];
}

const TICK_MS = 250;
const DEMO_SPEED_MPS = 3.4; // about 4:54 per km
const DEMO_FAST_FORWARD = 12; // one demo lap of APU takes about 45 seconds
const MIN_GPS_STEP_M = 5;
const MAX_GPS_ACCURACY_M = 35;

const NAV: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Home", icon: <Home className="w-5 h-5" /> },
  { id: "feed", label: "Feed", icon: <Newspaper className="w-5 h-5" /> },
  { id: "leaderboard", label: "Ranks", icon: <Trophy className="w-5 h-5" /> },
  { id: "shops", label: "Shops", icon: <ShoppingBag className="w-5 h-5" /> },
];

function formatPace(seconds: number, km: number): string {
  if (km < 0.05) return "--:--";
  const perKm = Math.round(seconds / km);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")}`;
}

function locationText(location: LocationState): { text: string; ok: boolean } {
  switch (location.kind) {
    case "found": {
      const km = distanceKm(location.position, APU_CENTER);
      return km <= APU_RADIUS_KM
        ? { text: `In the play area · ${km.toFixed(1)} km from APU`, ok: true }
        : { text: `Outside the play area · ${km.toFixed(1)} km from APU`, ok: false };
    }
    case "needs-https":
      return { text: "Location needs an https:// link", ok: false };
    case "denied":
      return { text: "Location blocked · allow it in your browser", ok: false };
    case "unavailable":
      return { text: "Can't get your location", ok: false };
    default:
      return { text: "Finding your location…", ok: false };
  }
}

export default function PaolaApp() {
  const [section, setSection] = useState<Section>("home");
  const [territories, setTerritories] = useState<Territory[]>(INITIAL_TERRITORIES);
  const [runners, setRunners] = useState<Record<RunnerId, RunnerFriend>>(RUNNER_PROFILES);
  const [activities, setActivities] = useState<RunActivity[]>(INITIAL_ACTIVITIES);
  const [merchants, setMerchants] = useState<MerchantPromo[]>(INITIAL_MERCHANTS);
  const [turfEvents, setTurfEvents] = useState<TurfEvent[]>(TURF_EVENTS);
  const [showWellbeingModal, setShowWellbeingModal] = useState(false);
  const [filter, setFilter] = useState<"everyone" | "mine">("everyone");
  const [mapCenter, setMapCenter] = useState<LatLng>(APU_CENTER);
  const [focus, setFocus] = useState<{ position: LatLng; nonce: number } | null>(null);
  const [view3d, setView3d] = useState(true);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [run, setRun] = useState<ActiveRun | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const location = useGeolocation();
  const runRef = useRef<ActiveRun | null>(null);
  const territoriesRef = useRef(territories);

  useEffect(() => {
    territoriesRef.current = territories;
  }, [territories]);

  function flash(setter: (fn: (curr: string | null) => string | null) => void, msg: string, ms: number) {
    setter(() => msg);
    setTimeout(() => setter((curr) => (curr === msg ? null : curr)), ms);
  }
  const showToast = (msg: string) => flash(setToast, msg, 3000);
  const showBanner = (msg: string) => flash(setBanner, msg, 3800);

  const publishRun = () => setRun(runRef.current ? { ...runRef.current } : null);

  // ---- Territory capture -------------------------------------------------

  function addTurfEvent(event: Omit<TurfEvent, "id" | "timeAgo" | "actorId">) {
    setTurfEvents((evs) => [
      { id: `te-${Date.now()}`, actorId: "you", timeAgo: "Just now", ...event },
      ...evs.slice(0, 7),
    ]);
  }

  /** A closed loop takes every rival territory whose centre lies inside it, or claims new ground. */
  function captureLoop(loop: LatLng[]) {
    const r = runRef.current;
    if (!r) return;
    const current = territoriesRef.current;
    const inside = current.filter((t) => isInside(centroid(t.path), loop));
    const stolen = inside.filter((t) => t.ownerId !== "you");
    const area = areaKm2(loop);
    const points = Math.round(area * 1000);

    if (stolen.length > 0) {
      const ids = new Set(stolen.map((t) => t.id));
      const next = current.map((t) => (ids.has(t.id) ? { ...t, ownerId: "you" as const } : t));
      territoriesRef.current = next;
      setTerritories(next);
      const first = stolen[0];
      const from = RUNNER_PROFILES[first.ownerId].name.split(" ")[0];
      r.captured = [...r.captured, { name: first.name, areaKm2: area }];
      setHighlightId(first.id);
      showBanner(`Captured ${first.name} from ${from}! +${area.toFixed(2)} km²`);
      addTurfEvent({ targetId: first.ownerId, zoneName: first.name, action: "stole", pointsDelta: points });
    } else if (inside.length > 0) {
      setHighlightId(inside[0].id);
      showBanner(`Defended ${inside[0].name}`);
      addTurfEvent({ zoneName: inside[0].name, action: "defended", pointsDelta: 0 });
    } else {
      const id = `you-${Date.now()}`;
      const name = `New Territory ${current.filter((t) => t.id.startsWith("you-")).length + 1}`;
      const next = [...current, { id, name, ownerId: "you" as const, path: loop }];
      territoriesRef.current = next;
      setTerritories(next);
      r.captured = [...r.captured, { name, areaKm2: area }];
      setHighlightId(id);
      showBanner(`New territory captured! +${area.toFixed(2)} km²`);
      addTurfEvent({ zoneName: name, action: "captured", pointsDelta: points });
    }
  }

  function addPoint(point: LatLng) {
    const r = runRef.current;
    if (!r || r.paused) return;
    const last = r.trail[r.trail.length - 1];
    if (last) r.distanceKm += distanceKm(last, point);
    r.trail = [...r.trail, point];
    const loop = findClosedLoop(r.trail, r.loopStart);
    if (loop) {
      r.loopStart = r.trail.length - 1;
      captureLoop(loop);
    }
  }

  // ---- Run engine: a clock tick, plus GPS fixes or the demo lap ----------

  const onTick = useEffectEvent(() => {
    const r = runRef.current;
    if (!r || r.paused) return;
    if (r.source === "demo") {
      const dt = (TICK_MS / 1000) * DEMO_FAST_FORWARD;
      r.seconds += dt;
      r.demoMeters += DEMO_SPEED_MPS * dt;
      addPoint(pointAlongLoop(DEMO_RUN_LOOP, r.demoMeters));
    } else {
      r.seconds += TICK_MS / 1000;
    }
    publishRun();
  });

  const isRunning = run !== null;
  const isPaused = run?.paused ?? false;
  useEffect(() => {
    if (!isRunning || isPaused) return;
    const timer = setInterval(() => onTick(), TICK_MS);
    return () => clearInterval(timer);
  }, [isRunning, isPaused]);

  const onGpsFix = useEffectEvent((loc: LocationState) => {
    const r = runRef.current;
    if (!r || r.source !== "gps" || r.paused || loc.kind !== "found") return;
    if (loc.accuracyM > MAX_GPS_ACCURACY_M) return;
    const last = r.trail[r.trail.length - 1];
    if (last && distanceKm(last, loc.position) * 1000 < MIN_GPS_STEP_M) return;
    addPoint(loc.position);
  });

  useEffect(() => {
    onGpsFix(location);
  }, [location]);

  function startRun() {
    const near =
      location.kind === "found" &&
      distanceKm(location.position, APU_CENTER) <= APU_RADIUS_KM;
    const start = location.kind === "found" && near ? location.position : DEMO_RUN_LOOP[0];
    runRef.current = {
      source: near ? "gps" : "demo",
      paused: false,
      seconds: 0,
      distanceKm: 0,
      trail: [start],
      loopStart: 0,
      demoMeters: 0,
      captured: [],
    };
    publishRun();
    setHighlightId(null);
    setSection("home");
    setFocus({ position: start, nonce: Date.now() });
    showBanner(
      near
        ? "GPS locked · run a loop to capture the area inside"
        : location.kind === "found"
        ? "You're outside the play area · showing a demo lap of APU"
        : "Demo lap around APU · real GPS runs need https on your phone"
    );
  }

  function togglePause() {
    if (!runRef.current) return;
    runRef.current.paused = !runRef.current.paused;
    publishRun();
  }

  function finishRun() {
    const r = runRef.current;
    if (!r) return;
    runRef.current = null;
    setRun(null);

    const paceStr = formatPace(r.seconds, r.distanceKm);
    const names = r.captured.map((c) => c.name);
    const avgHr = r.source === "demo" ? 152 : 0; // browsers can't read heart rate
    const activity: RunActivity = {
      id: `act-${Date.now()}`,
      runnerId: "you",
      title: names.length > 0 ? `Territory Run · ${names[0]}` : "Run around APU",
      timeAgo: "Just now",
      distanceKm: Number(r.distanceKm.toFixed(2)),
      durationMin: Number((r.seconds / 60).toFixed(1)),
      paceStr,
      elevationM: Math.round(r.distanceKm * 6),
      avgHr,
      splits: [82, 88, 93, 95, 90],
      zonesCaptured: names,
      routePath: "M18,52 C34,16 68,14 84,38 C90,54 58,64 26,56 Z",
      kudos: 0,
      likedByMe: false,
      wellbeingTag: "Territory Run",
    };
    setActivities((prev) => [activity, ...prev]);
    setRunners((prev) => ({
      ...prev,
      you: { ...prev.you, weeklyKm: Number((prev.you.weeklyKm + r.distanceKm).toFixed(1)) },
    }));
    setSummary({
      distanceKm: r.distanceKm,
      durationSec: Math.round(r.seconds),
      paceStr,
      avgHr,
      capturedZones: r.captured.map((c) => `${c.name} · ${c.areaKm2.toFixed(2)} km²`),
    });
  }

  // ---- Other actions -----------------------------------------------------

  function locateMe() {
    if (location.kind === "found") {
      setFocus({ position: location.position, nonce: Date.now() });
    } else {
      showToast(locationText(location).text);
    }
  }

  function handleToggleKudos(activityId: string) {
    setActivities((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? { ...a, likedByMe: !a.likedByMe, kudos: a.likedByMe ? a.kudos - 1 : a.kudos + 1 }
          : a
      )
    );
  }

  function handleClaimPromo(merchantId: string) {
    setMerchants((prev) => prev.map((m) => (m.id === merchantId ? { ...m, claimed: true } : m)));
    showToast("Runner QR Pass claimed & saved!");
  }

  function handleAddMerchantPromo(promo: MerchantPromo) {
    setMerchants((prev) => [promo, ...prev]);
    showToast(`Published ${promo.shopName} promotion!`);
  }

  // ---- Derived values ----------------------------------------------------

  const visibleTerritories = useMemo(
    () => (filter === "mine" ? territories.filter((t) => t.ownerId === "you") : territories),
    [filter, territories]
  );
  const centerTerritory = useMemo(
    () => territories.find((t) => isInside(mapCenter, t.path)) ?? null,
    [territories, mapCenter]
  );
  const yourTerritories = territories.filter((t) => t.ownerId === "you");
  const yourAreaKm2 = yourTerritories.reduce((sum, t) => sum + areaKm2(t.path), 0);
  const expanded = !isRunning && section !== "home";
  const status = locationText(location);
  const livePace = run ? formatPace(run.seconds, run.distanceKm) : "--:--";
  const sheetTitle = isRunning
    ? "Running"
    : NAV.find((n) => n.id === section)?.label === "Ranks"
    ? "Leaderboard"
    : NAV.find((n) => n.id === section)?.label;

  return (
    <IPhone16ProMaxShell
      isRunning={isRunning}
      livePace={livePace}
      liveSeconds={Math.floor(run?.seconds ?? 0)}
      zonesCapturedThisRun={run?.captured.length ?? 0}
      onTapDynamicIsland={() => setSection("home")}
    >
      {/* Full-screen map */}
      <PlayMap
        className="absolute inset-0"
        territories={visibleTerritories}
        highlightId={highlightId}
        location={location}
        runner={run?.source === "demo" ? run.trail[run.trail.length - 1] : null}
        trail={run?.trail ?? []}
        focus={focus}
        view3d={view3d}
        onCenterChange={setMapCenter}
        on3dZoneChange={(inside) => {
          if (!inside && view3d) showToast("3D buildings show within 2 km of APU");
        }}
      />

      {/* Location status and map buttons */}
      {!expanded && (
        <>
          <div className="absolute top-14 left-3 right-16 z-10 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 shadow-sm border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              {status.ok ? (
                <LocateFixed className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <LocateOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              {status.text}
            </span>
          </div>
          <div className="absolute top-14 right-3 z-10 flex flex-col gap-2">
            <button
              type="button"
              onClick={locateMe}
              aria-label="Show my location"
              className="w-11 h-11 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LocateFixed className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setView3d((v) => !v)}
              aria-label={view3d ? "Switch to flat map" : "Switch to 3D buildings"}
              aria-pressed={view3d}
              className={`w-11 h-11 rounded-full shadow-md border flex items-center justify-center text-xs font-extrabold cursor-pointer ${
                view3d
                  ? "bg-slate-900 border-slate-900 text-white"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              3D
            </button>
            <button
              type="button"
              onClick={() => setShowWellbeingModal(true)}
              aria-label="Care Hub"
              className="w-11 h-11 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center text-emerald-600 hover:bg-slate-50 cursor-pointer"
            >
              <HeartPulse className="w-5 h-5" />
            </button>
          </div>
        </>
      )}

      {banner && (
        <div className="absolute top-24 left-4 right-4 z-30 rounded-2xl bg-gradient-to-r from-[#FC4C02] to-amber-500 px-3.5 py-2.5 text-white text-xs font-extrabold shadow-lg text-center">
          {banner}
        </div>
      )}

      {toast && (
        <div className="absolute top-14 left-4 right-4 z-40 rounded-2xl bg-slate-900 text-white px-3.5 py-2 text-xs font-bold text-center shadow-xl">
          {toast}
        </div>
      )}

      {/* Bottom sheet */}
      <div
        className={`absolute inset-x-2 bottom-5 z-20 flex flex-col rounded-[28px] bg-white border border-slate-200 shadow-[0_-10px_40px_rgba(15,23,42,0.18)] overflow-hidden ${
          expanded ? "top-12" : ""
        }`}
      >
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-200" />

        <header className="shrink-0 flex items-center justify-between px-4 pt-2 pb-2">
          {section === "home" && !isRunning ? (
            <h1 className="text-2xl font-extrabold tracking-tight">
              <span className="text-slate-900">Pao</span>
              <span className="text-[#FC4C02]">La</span>
            </h1>
          ) : (
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{sheetTitle}</h1>
          )}
          <div className="flex items-center gap-2">
            <span className="text-right leading-tight">
              <span className="block font-mono text-sm font-extrabold text-slate-900">
                {yourAreaKm2.toFixed(2)}
              </span>
              <span className="block text-[10px] text-slate-500">km² yours</span>
            </span>
            <span className="w-11 h-11 rounded-full p-[3px] bg-gradient-to-br from-[#FC4C02] to-amber-400">
              <span className="w-full h-full rounded-full bg-[#FC4C02] border-2 border-white flex items-center justify-center text-xs font-extrabold text-white">
                {runners.you.initials}
              </span>
            </span>
          </div>
        </header>

        {isRunning && run ? (
          <RunSheet
            source={run.source}
            isPaused={run.paused}
            seconds={run.seconds}
            distanceKm={run.distanceKm}
            paceStr={livePace}
            capturedKm2={run.captured.reduce((s, c) => s + c.areaKm2, 0)}
            capturedNames={run.captured.map((c) => c.name)}
            onPauseResume={togglePause}
            onFinish={finishRun}
          />
        ) : section === "home" ? (
          <div className="px-4 pb-2 space-y-3">
            <div className="inline-flex rounded-full bg-slate-100 p-1">
              {(
                [
                  { id: "everyone", label: "Everyone" },
                  { id: "mine", label: "My Territory" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    filter === opt.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {centerTerritory ? (
                <span
                  className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-xs font-extrabold text-white"
                  style={{ backgroundColor: runners[centerTerritory.ownerId].color }}
                >
                  {runners[centerTerritory.ownerId].initials}
                </span>
              ) : (
                <span className="w-11 h-11 shrink-0 rounded-full border-2 border-dashed border-slate-300" />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-slate-500">
                  {centerTerritory ? "Owner of this area" : "This area"}
                </div>
                <div className="text-sm font-bold text-slate-900 truncate">
                  {centerTerritory ? runners[centerTerritory.ownerId].name : "Unclaimed"}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {centerTerritory ? centerTerritory.name : "Run a loop around it to claim it"}
                </div>
              </div>
              {centerTerritory && (
                <div className="text-right shrink-0">
                  <div className="font-mono text-xl font-extrabold text-slate-900">
                    {areaKm2(centerTerritory.path).toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500">km²</div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            {section === "feed" && (
              <FeedTab
                activities={activities}
                runners={runners}
                yourAreaKm2={yourAreaKm2}
                yourTerritoryCount={yourTerritories.length}
                rivalTerritoryCount={territories.length - yourTerritories.length}
                featuredMerchant={merchants[0]}
                onToggleKudos={handleToggleKudos}
                onOpenRun={startRun}
                onOpenMap={() => setSection("home")}
                onOpenMerchants={() => setSection("shops")}
                onOpenWellbeing={() => setShowWellbeingModal(true)}
              />
            )}
            {section === "leaderboard" && (
              <LeaderboardTab runners={runners} territories={territories} events={turfEvents} />
            )}
            {section === "shops" && (
              <MerchantsTab
                merchants={merchants}
                zones={INITIAL_ZONES}
                onClaimPromo={handleClaimPromo}
                onAddMerchantPromo={handleAddMerchantPromo}
                onJumpToZone={() => setSection("home")}
              />
            )}
          </div>
        )}

        {!isRunning && (
          <div className="shrink-0 flex items-center gap-2 px-2 pb-2 pt-1">
            <nav className="flex-1 grid grid-cols-4 rounded-full bg-slate-100 p-1">
              {NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-bold transition cursor-pointer ${
                    section === item.id
                      ? "bg-white text-[#FC4C02] shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
            <button
              type="button"
              onClick={startRun}
              aria-label="Start a run"
              className="w-14 h-14 shrink-0 rounded-full bg-[#FC4C02] hover:bg-[#ff5b17] text-white flex items-center justify-center shadow-[0_6px_20px_rgba(252,76,2,0.45)] transition cursor-pointer"
            >
              <Play className="w-6 h-6 fill-white ml-0.5" />
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      {showWellbeingModal && (
        <WellbeingModal
          services={WELLBEING_SERVICES}
          onClose={() => setShowWellbeingModal(false)}
          onJumpToWellbeingMap={() => setSection("home")}
        />
      )}

      {summary && (
        <PostRunSummaryModal
          distanceKm={summary.distanceKm}
          durationSec={summary.durationSec}
          paceStr={summary.paceStr}
          avgHr={summary.avgHr}
          capturedZones={summary.capturedZones}
          unlockedMerchantNames={[]}
          onClose={() => {
            setSummary(null);
            setSection("feed");
          }}
          onViewMerchants={() => setSection("shops")}
        />
      )}
    </IPhone16ProMaxShell>
  );
}
