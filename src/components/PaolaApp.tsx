"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  HeartPulse,
  Map as MapIcon,
  Play,
  ShoppingBag,
  Swords,
} from "lucide-react";
import IPhone16ProMaxShell from "@/components/IPhone16ProMaxShell";
import FeedTab from "@/components/FeedTab";
import TerritoryMap, { ZoneInspectorCard } from "@/components/TerritoryMap";
import RunTab from "@/components/RunTab";
import BattleTab from "@/components/BattleTab";
import MerchantsTab from "@/components/MerchantsTab";
import WellbeingModal from "@/components/WellbeingModal";
import PostRunSummaryModal from "@/components/PostRunSummaryModal";
import {
  INITIAL_ACTIVITIES,
  INITIAL_MERCHANTS,
  INITIAL_ZONES,
  RUNNER_PROFILES,
  SIMULATED_RUN_WAYPOINTS,
  TURF_EVENTS,
  WELLBEING_SERVICES,
} from "@/data/mockData";
import {
  MapLayer,
  MerchantPromo,
  OwnerId,
  RunActivity,
  RunnerFriend,
  TabKey,
  TerritoryZone,
  TurfEvent,
} from "@/types/paola";

function formatPace(paceSec: number): string {
  const m = Math.floor(paceSec / 60);
  const s = Math.round(paceSec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function PaolaApp() {
  const [activeTab, setActiveTab] = useState<TabKey>("feed");
  const [zones, setZones] = useState<TerritoryZone[]>(INITIAL_ZONES);
  const [runners, setRunners] =
    useState<Record<Exclude<OwnerId, "neutral">, RunnerFriend>>(RUNNER_PROFILES);
  const [activities, setActivities] =
    useState<RunActivity[]>(INITIAL_ACTIVITIES);
  const [merchants, setMerchants] =
    useState<MerchantPromo[]>(INITIAL_MERCHANTS);
  const [turfEvents, setTurfEvents] = useState<TurfEvent[]>(TURF_EVENTS);

  // Map & modals
  const [mapLayer, setMapLayer] = useState<MapLayer>("all");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>("z2");
  const [showWellbeingModal, setShowWellbeingModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Live run state
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 3>(3);
  const [stepIdx, setStepIdx] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [liveDistanceKm, setLiveDistanceKm] = useState(0);
  const [livePaceSec, setLivePaceSec] = useState(312);
  const [liveHr, setLiveHr] = useState(134);
  const [trailPoints, setTrailPoints] = useState<[number, number][]>([
    [SIMULATED_RUN_WAYPOINTS[0].x, SIMULATED_RUN_WAYPOINTS[0].y],
  ]);
  const [activeCaptureZoneId, setActiveCaptureZoneId] = useState<string | null>(
    "z5"
  );
  const [activeCaptureProgress, setActiveCaptureProgress] = useState(0);
  const [capturedZonesThisRun, setCapturedZonesThisRun] = useState<string[]>(
    []
  );
  const [unlockedMerchantNamesRun, setUnlockedMerchantNamesRun] = useState<
    string[]
  >([]);
  const [liveBanner, setLiveBanner] = useState<string | null>(null);
  const [targetZoneName, setTargetZoneName] = useState<string | null>(null);
  const [summaryData, setSummaryData] = useState<{
    distanceKm: number;
    durationSec: number;
    paceStr: string;
    avgHr: number;
    capturedZones: string[];
    unlockedMerchantNames: string[];
  } | null>(null);

  // Refs for clean StrictMode-safe simulation tick
  const simStateRef = useRef({
    stepIdx: 0,
    captureProgress: 0,
    zones: INITIAL_ZONES,
    merchants: INITIAL_MERCHANTS,
    runners: RUNNER_PROFILES,
  });

  useEffect(() => {
    simStateRef.current.zones = zones;
  }, [zones]);

  useEffect(() => {
    simStateRef.current.merchants = merchants;
  }, [merchants]);

  useEffect(() => {
    simStateRef.current.runners = runners;
  }, [runners]);

  function showToastMessage(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  }

  // Live run simulation loop
  useEffect(() => {
    if (!isRunning || isPaused) return;

    const intervalMs = simSpeed === 3 ? 450 : 1000;
    const timer = setInterval(() => {
      const nextIdx =
        (simStateRef.current.stepIdx + 1) % SIMULATED_RUN_WAYPOINTS.length;
      simStateRef.current.stepIdx = nextIdx;
      const wp = SIMULATED_RUN_WAYPOINTS[nextIdx];

      setStepIdx(nextIdx);
      setLiveSeconds((s) => s + (simSpeed === 3 ? 6 : 2));
      setLiveDistanceKm((d) => Number((d + 0.36).toFixed(2)));
      setLivePaceSec(wp.paceSec);
      setLiveHr(wp.hr);
      setActiveCaptureZoneId(wp.zoneId);
      setTrailPoints((pts) =>
        nextIdx === 0 ? [[wp.x, wp.y]] : [...pts, [wp.x, wp.y]]
      );

      const target = simStateRef.current.zones.find((z) => z.id === wp.zoneId);
      if (!target) return;

      if (target.ownerId === "you") {
        simStateRef.current.captureProgress = 100;
        setActiveCaptureProgress(100);
        return;
      }

      const nextProg = Math.min(100, simStateRef.current.captureProgress + 50);
      if (nextProg < 100) {
        simStateRef.current.captureProgress = nextProg;
        setActiveCaptureProgress(nextProg);
        return;
      }

      // Zone captured! Reset progress and flip ownership cleanly
      simStateRef.current.captureProgress = 0;
      setActiveCaptureProgress(0);

      const previousOwner = target.ownerId;
      const prevOwnerName =
        previousOwner === "neutral"
          ? null
          : simStateRef.current.runners[previousOwner]?.name.split(" ")[0];

      setZones((prevZones) =>
        prevZones.map((z) =>
          z.id === target.id
            ? {
                ...z,
                ownerId: "you",
                captureProgress: 100,
                contested: false,
                defenseHoursLeft: 24,
              }
            : z
        )
      );

      setCapturedZonesThisRun((list) =>
        list.includes(target.name) ? list : [...list, target.name]
      );

      setTurfEvents((evs) => [
        {
          id: `te-${Date.now()}`,
          actorId: "you",
          targetId: previousOwner === "neutral" ? undefined : previousOwner,
          zoneName: target.name,
          action: previousOwner === "neutral" ? "captured" : "stole",
          timeAgo: "Just now",
          pointsDelta: target.pointsValue,
        },
        ...evs.slice(0, 7),
      ]);

      const newlyUnlocked = simStateRef.current.merchants.filter(
        (m) => m.zoneId === target.id && !m.unlocked
      );
      if (newlyUnlocked.length > 0) {
        setMerchants((prevM) =>
          prevM.map((m) =>
            m.zoneId === target.id ? { ...m, unlocked: true } : m
          )
        );
        setUnlockedMerchantNamesRun((names) => {
          const added = newlyUnlocked
            .map((m) => m.shopName)
            .filter((n) => !names.includes(n));
          return [...names, ...added];
        });
      }

      const msg = prevOwnerName
        ? `Stole ${target.name} from ${prevOwnerName}!`
        : `Captured ${target.name}! +${target.pointsValue} pts`;
      setLiveBanner(msg);
      setTimeout(() => {
        setLiveBanner((curr) => (curr === msg ? null : curr));
      }, 3200);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isRunning, isPaused, simSpeed]);

  const currentWaypoint = SIMULATED_RUN_WAYPOINTS[stepIdx];
  const livePaceStr = useMemo(() => formatPace(livePaceSec), [livePaceSec]);

  function handleStartRun(customZone?: TerritoryZone) {
    if (customZone) {
      setTargetZoneName(customZone.name);
      setActiveCaptureZoneId(customZone.id);
    } else {
      setTargetZoneName(null);
    }
    simStateRef.current.stepIdx = 0;
    simStateRef.current.captureProgress = 25;
    setActiveTab("run");
    setIsRunning(true);
    setIsPaused(false);
    setStepIdx(0);
    setLiveSeconds(0);
    setLiveDistanceKm(0.05);
    setLivePaceSec(308);
    setLiveHr(138);
    setTrailPoints([
      [SIMULATED_RUN_WAYPOINTS[0].x, SIMULATED_RUN_WAYPOINTS[0].y],
    ]);
    setActiveCaptureProgress(25);
    setCapturedZonesThisRun([]);
    setUnlockedMerchantNamesRun([]);
    setLiveBanner("GPS Locked · Run through rival turf to capture!");
    setTimeout(() => setLiveBanner(null), 2600);
  }

  function handleFinishRun() {
    const finalDist = Math.max(0.45, liveDistanceKm);
    const finalDur = Math.max(120, liveSeconds);
    const finalCaptured = [...capturedZonesThisRun];
    const finalUnlocked = [...unlockedMerchantNamesRun];

    setIsRunning(false);
    setIsPaused(false);

    const newActivity: RunActivity = {
      id: `act-${Date.now()}`,
      runnerId: "you",
      title:
        finalCaptured.length > 0
          ? `Turf Raid · ${finalCaptured[0]}${
              finalCaptured.length > 1 ? ` +${finalCaptured.length - 1}` : ""
            }`
          : "City Park Conditioning Run",
      timeAgo: "Just now",
      distanceKm: finalDist,
      durationMin: Number((finalDur / 60).toFixed(1)),
      paceStr: livePaceStr,
      elevationM: Math.round(finalDist * 9),
      avgHr: liveHr,
      splits: [82, 88, 93, 95, 90],
      zonesCaptured: finalCaptured,
      routePath: "M18,52 C34,16 68,14 84,38 C90,54 58,64 26,56 Z",
      kudos: 1,
      likedByMe: false,
      wellbeingTag: "Turf Capture + Active Recovery",
    };

    setActivities((prev) => [newActivity, ...prev]);
    setRunners((prev) => ({
      ...prev,
      you: {
        ...prev.you,
        weeklyKm: Number((prev.you.weeklyKm + finalDist).toFixed(1)),
        zonesOwned: zones.filter((z) => z.ownerId === "you").length,
      },
    }));

    setSummaryData({
      distanceKm: finalDist,
      durationSec: finalDur,
      paceStr: livePaceStr,
      avgHr: liveHr,
      capturedZones: finalCaptured,
      unlockedMerchantNames: finalUnlocked,
    });
  }

  function handleToggleKudos(activityId: string) {
    setActivities((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? {
              ...a,
              likedByMe: !a.likedByMe,
              kudos: a.likedByMe ? a.kudos - 1 : a.kudos + 1,
            }
          : a
      )
    );
  }

  function handleClaimPromo(merchantId: string) {
    setMerchants((prev) =>
      prev.map((m) => (m.id === merchantId ? { ...m, claimed: true } : m))
    );
    showToastMessage("Runner QR Pass claimed & saved!");
  }

  function handleAddMerchantPromo(promo: MerchantPromo) {
    setMerchants((prev) => [promo, ...prev]);
    showToastMessage(`Published ${promo.shopName} promotion!`);
  }

  function handleChallengeFriend(
    friend: RunnerFriend,
    targetZone?: TerritoryZone
  ) {
    if (targetZone) {
      handleStartRun(targetZone);
      showToastMessage(
        `Challenging ${friend.name.split(" ")[0]} for ${targetZone.name}!`
      );
      return;
    }
    setTurfEvents((prev) => [
      {
        id: `te-${Date.now()}`,
        actorId: "you",
        targetId: friend.id,
        zoneName: "Next 5K Turf Duel",
        action: "challenged",
        timeAgo: "Just now",
        pointsDelta: 0,
      },
      ...prev.slice(0, 7),
    ]);
    showToastMessage(`Turf battle invite sent to ${friend.name}!`);
  }

  const selectedZone = zones.find((z) => z.id === selectedZoneId) ?? null;
  const selectedZoneMerchant = selectedZone
    ? merchants.find((m) => m.zoneId === selectedZone.id)
    : undefined;
  const yourZonesCount = zones.filter((z) => z.ownerId === "you").length;

  return (
    <IPhone16ProMaxShell
      isRunning={isRunning}
      livePace={livePaceStr}
      liveSeconds={liveSeconds}
      zonesCapturedThisRun={capturedZonesThisRun.length}
      onTapDynamicIsland={() => {
        if (isRunning) setActiveTab("run");
      }}
    >
      {/* Top App Header */}
      <header className="shrink-0 px-4 pt-1.5 pb-2.5 bg-[#0B0F17]/95 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FC4C02] to-amber-500 flex items-center justify-center shadow-[0_4px_14px_rgba(252,76,2,0.4)]">
            <Activity className="w-4 h-4 text-white stroke-[2.5]" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight leading-none">
              <span className="text-white">Pao</span>
              <span className="text-[#FC4C02]">La</span>
            </div>
            <div className="text-[10px] text-slate-400 font-medium mt-0.5">
              Run · Capture · Care
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWellbeingModal(true)}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 transition cursor-pointer"
          >
            <HeartPulse className="w-3.5 h-3.5" />
            Care Hub
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("battle")}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 pl-1 pr-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
            title="Your Turf Holdings"
          >
            <span className="w-6 h-6 rounded-full bg-[#FC4C02] flex items-center justify-center text-[10px] font-extrabold">
              KR
            </span>
            <span>{yourZonesCount}z</span>
          </button>
        </div>
      </header>

      {/* Floating Toast inside Phone Viewport */}
      {toast && (
        <div className="absolute top-16 left-4 right-4 z-40 rounded-2xl bg-emerald-500 text-slate-950 px-3.5 py-2 text-xs font-extrabold text-center shadow-xl">
          {toast}
        </div>
      )}

      {/* Active Tab Body */}
      {activeTab === "feed" && (
        <FeedTab
          activities={activities}
          runners={runners}
          zones={zones}
          featuredMerchant={merchants[0]}
          onToggleKudos={handleToggleKudos}
          onOpenRun={() => setActiveTab("run")}
          onOpenMap={() => setActiveTab("map")}
          onOpenMerchants={() => setActiveTab("merchants")}
          onOpenWellbeing={() => setShowWellbeingModal(true)}
        />
      )}

      {activeTab === "map" && (
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24 space-y-3">
          <div className="flex items-center justify-between pt-1">
            <div>
              <h2 className="text-sm font-extrabold text-white">
                City Territory Map
              </h2>
              <p className="text-[11px] text-slate-400">
                Tap any sector to inspect turf, merchant drops & care stops
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold text-[#FC4C02]">
              {yourZonesCount}/{zones.length} Yours
            </span>
          </div>

          <TerritoryMap
            zones={zones}
            runners={runners}
            merchants={merchants}
            selectedZoneId={selectedZoneId}
            onSelectZone={(id) => setSelectedZoneId(id)}
            layer={mapLayer}
            onChangeLayer={setMapLayer}
            isRunning={isRunning && !isPaused}
            runnerPosition={
              isRunning ? [currentWaypoint.x, currentWaypoint.y] : [220, 198]
            }
            trailPoints={isRunning ? trailPoints : []}
            activeCaptureZoneId={isRunning ? activeCaptureZoneId : null}
            activeCaptureProgress={activeCaptureProgress}
          />

          {selectedZone && (
            <ZoneInspectorCard
              zone={selectedZone}
              runners={runners}
              merchant={selectedZoneMerchant}
              onStartCaptureRun={(z) => handleStartRun(z)}
              onViewMerchant={() => setActiveTab("merchants")}
              onClose={() => setSelectedZoneId(null)}
            />
          )}
        </div>
      )}

      {activeTab === "run" && (
        <RunTab
          zones={zones}
          runners={runners}
          merchants={merchants}
          isRunning={isRunning}
          isPaused={isPaused}
          liveSeconds={liveSeconds}
          liveDistanceKm={liveDistanceKm}
          livePace={livePaceStr}
          liveHr={liveHr}
          simSpeed={simSpeed}
          onToggleSimSpeed={() => setSimSpeed((s) => (s === 3 ? 1 : 3))}
          runnerPosition={[currentWaypoint.x, currentWaypoint.y]}
          trailPoints={trailPoints}
          activeCaptureZoneId={activeCaptureZoneId}
          activeCaptureProgress={activeCaptureProgress}
          capturedZonesThisRun={capturedZonesThisRun}
          liveBanner={liveBanner}
          targetZoneName={targetZoneName}
          onStartRun={() => handleStartRun()}
          onPauseResume={() => setIsPaused((p) => !p)}
          onFinishRun={handleFinishRun}
          onSelectZone={(id) => {
            setSelectedZoneId(id);
            setActiveTab("map");
          }}
        />
      )}

      {activeTab === "battle" && (
        <BattleTab
          runners={runners}
          zones={zones}
          events={turfEvents}
          onChallengeFriend={handleChallengeFriend}
        />
      )}

      {activeTab === "merchants" && (
        <MerchantsTab
          merchants={merchants}
          zones={zones}
          onClaimPromo={handleClaimPromo}
          onAddMerchantPromo={handleAddMerchantPromo}
          onJumpToZone={(zId) => {
            setSelectedZoneId(zId);
            setMapLayer("merchants");
            setActiveTab("map");
          }}
        />
      )}

      {/* iPhone 16 Pro Max Bottom Tab Bar */}
      <nav className="absolute bottom-0 left-0 right-0 z-30 bg-[#0B0F17]/95 backdrop-blur-xl border-t border-white/10 px-3 pt-2 pb-2 grid grid-cols-5 items-end">
        <NavButton
          label="Feed"
          active={activeTab === "feed"}
          onClick={() => setActiveTab("feed")}
          icon={<Activity className="w-5 h-5" />}
        />
        <NavButton
          label="Turf Map"
          active={activeTab === "map"}
          onClick={() => setActiveTab("map")}
          icon={<MapIcon className="w-5 h-5" />}
        />

        {/* Raised Strava-style Center Run CTA */}
        <div className="flex flex-col items-center -mt-5">
          <button
            type="button"
            onClick={() => setActiveTab("run")}
            className={`w-13 h-13 rounded-full flex items-center justify-center border-4 border-[#0B0F17] shadow-[0_6px_20px_rgba(252,76,2,0.5)] transition cursor-pointer ${
              isRunning
                ? "bg-emerald-500 text-slate-950 animate-pulse"
                : activeTab === "run"
                ? "bg-[#ff5b17] text-white"
                : "bg-[#FC4C02] text-white hover:bg-[#ff5b17]"
            }`}
            aria-label="Record Run"
          >
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </button>
          <span
            className={`text-[10px] font-bold mt-0.5 ${
              activeTab === "run" || isRunning
                ? "text-[#FC4C02]"
                : "text-slate-400"
            }`}
          >
            {isRunning ? "LIVE" : "Run"}
          </span>
        </div>

        <NavButton
          label="Battles"
          active={activeTab === "battle"}
          onClick={() => setActiveTab("battle")}
          icon={<Swords className="w-5 h-5" />}
        />
        <NavButton
          label="Shops"
          active={activeTab === "merchants"}
          onClick={() => setActiveTab("merchants")}
          icon={<ShoppingBag className="w-5 h-5" />}
        />
      </nav>

      {/* Modals */}
      {showWellbeingModal && (
        <WellbeingModal
          services={WELLBEING_SERVICES}
          onClose={() => setShowWellbeingModal(false)}
          onJumpToWellbeingMap={() => {
            setMapLayer("wellbeing");
            setActiveTab("map");
          }}
        />
      )}

      {summaryData && (
        <PostRunSummaryModal
          distanceKm={summaryData.distanceKm}
          durationSec={summaryData.durationSec}
          paceStr={summaryData.paceStr}
          avgHr={summaryData.avgHr}
          capturedZones={summaryData.capturedZones}
          unlockedMerchantNames={summaryData.unlockedMerchantNames}
          onClose={() => {
            setSummaryData(null);
            setActiveTab("feed");
          }}
          onViewMerchants={() => setActiveTab("merchants")}
        />
      )}
    </IPhone16ProMaxShell>
  );
}

function NavButton({
  label,
  active,
  onClick,
  icon,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 py-1 transition cursor-pointer ${
        active ? "text-[#FC4C02]" : "text-slate-400 hover:text-slate-200"
      }`}
    >
      {icon}
      <span className="text-[10px] font-semibold">{label}</span>
    </button>
  );
}
