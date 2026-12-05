"use client";

import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  CircleCheck,
  Flag,
  HeartPulse,
  Map as MapIcon,
  LocateFixed,
  LocateOff,
  Newspaper,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActivityDetail } from "@/components/paola/ActivityDetail";
import { RunMomentCard, type RunMoment } from "@/components/paola/CaptureCard";
import { PhoneSheet } from "@/components/paola/PhoneSheet";
import { RunnerAvatar } from "@/components/paola/RunnerAvatar";
import { Toast, type ToastState } from "@/components/paola/Toast";
import ProfileTab from "@/components/ProfileTab";
import SaveRunScreen, { RunDraft } from "@/components/SaveRunScreen";
import IPhone16ProMaxShell from "@/components/IPhone16ProMaxShell";
import PlayMap from "@/components/PlayMap";
import RunSheet from "@/components/RunSheet";
import FeedTab from "@/components/FeedTab";
import LeaderboardTab from "@/components/LeaderboardTab";
import PerksTab from "@/components/MerchantsTab";
import WellbeingModal from "@/components/WellbeingModal";
import {
  INITIAL_ACTIVITIES,
  BATTLE_DAILY_LAP_CAP,
  INITIAL_BATTLES,
  INITIAL_MERCHANTS,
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
import { yourStanding } from "@/lib/battles";
import { formatPace, formatSecPerKm } from "@/lib/runStats";
import { DealBattle, MerchantPromo, RunActivity, RunnerFriend, TurfEvent } from "@/types/paola";

type Section = "home" | "feed" | "leaderboard" | "perks" | "you";

interface ActiveRun {
  source: "gps" | "demo";
  paused: boolean;
  seconds: number;
  distanceKm: number;
  trail: LatLng[];
  /** Trail index after the last capture; only later points can close a new loop. */
  loopStart: number;
  demoMeters: number;
  captured: { name: string; areaKm2: number; from?: string }[];
  /** Seconds for each finished km, and the run clock when the current km began. */
  splitSecs: number[];
  splitStartSec: number;
}

const TICK_MS = 250;
const DEMO_SPEED_MPS = 3.4; // about 4:54 per km
const DEMO_FAST_FORWARD = 12; // one demo lap of APU takes about 45 seconds
const MIN_GPS_STEP_M = 5;
const MAX_GPS_ACCURACY_M = 35;

/** iOS tab bar: four destinations around a centre Record button (Strava's pattern). */
const NAV_LEFT: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Map", icon: <MapIcon /> },
  { id: "feed", label: "Feed", icon: <Newspaper /> },
];
const NAV_RIGHT: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "leaderboard", label: "Ranks", icon: <Trophy /> },
  { id: "perks", label: "Perks", icon: <Sparkles /> },
];

const SHEET_TITLES: Record<Section, string> = {
  home: "PaoLa",
  feed: "Feed",
  leaderboard: "Ranks",
  perks: "Perks",
  you: "You",
};

/** Wall-clock time for ids and timers. Only ever called from event handlers, never during render. */
const now = () => Date.now();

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
  const [battles, setBattles] = useState<DealBattle[]>(INITIAL_BATTLES);
  const [showWellbeingModal, setShowWellbeingModal] = useState(false);
  const [filter, setFilter] = useState<"everyone" | "mine">("everyone");
  const [mapCenter, setMapCenter] = useState<LatLng>(APU_CENTER);
  const [focus, setFocus] = useState<{ position: LatLng; nonce: number } | null>(null);
  const [view3d, setView3d] = useState(true);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [run, setRun] = useState<ActiveRun | null>(null);
  const [moment, setMoment] = useState<RunMoment | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [showPreRun, setShowPreRun] = useState(false);
  const [justSavedId, setJustSavedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<RunDraft | null>(null);
  const [openActivityId, setOpenActivityId] = useState<string | null>(null);
  const [sessionKm, setSessionKm] = useState(0);

  const location = useGeolocation();
  const runRef = useRef<ActiveRun | null>(null);
  const territoriesRef = useRef(territories);
  /** Map state from before the run, restored if the run is discarded. */
  const captureShownUntil = useRef(0);
  const beforeRunRef = useRef<{ territories: Territory[]; events: TurfEvent[]; battles: DealBattle[] } | null>(null);
  const battlesRef = useRef(battles);
  useEffect(() => {
    battlesRef.current = battles;
  }, [battles]);

  useEffect(() => {
    territoriesRef.current = territories;
  }, [territories]);

  /** Toasts auto-dismiss after 4s, or 6s when they offer Undo (feedback-patterns). */
  function showToast(message: string, extra: Omit<ToastState, "id" | "message"> = {}) {
    const id = now();
    setToast({ id, message, ...extra });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), extra.action ? 6000 : 4000);
  }
  function showMoment(m: Omit<RunMoment, "id">) {
    // A km split never covers a capture: the capture is the run's peak moment.
    if (m.kind === "split" && now() < captureShownUntil.current) return;
    // A battle lap waits for any capture card to finish, so the two peaks don't collide.
    const wait = m.kind === "battle" ? Math.max(0, captureShownUntil.current - now()) : 0;
    if (wait > 0) {
      captureShownUntil.current += 4200;
      setTimeout(() => showMomentNow(m), wait);
      return;
    }
    showMomentNow(m);
  }
  function showMomentNow(m: Omit<RunMoment, "id">) {
    const id = now();
    if (m.kind !== "split") captureShownUntil.current = Math.max(captureShownUntil.current, id + 4200);
    setMoment({ ...m, id } as RunMoment);
    setTimeout(() => setMoment((cur) => (cur?.id === id ? null : cur)), m.kind === "split" ? 2600 : 4200);
    if (m.kind !== "split") navigator.vibrate?.([30, 40, 60]);
  }

  const publishRun = () => setRun(runRef.current ? { ...runRef.current } : null);

  // ---- Territory capture -------------------------------------------------

  function addTurfEvent(event: Omit<TurfEvent, "id" | "timeAgo" | "actorId">) {
    setTurfEvents((evs) => [
      { id: `te-${now()}`, actorId: "you", timeAgo: "Just now", ...event },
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
    scoreBattleLaps(new Set(inside.map((t) => t.id)));

    if (stolen.length > 0) {
      const ids = new Set(stolen.map((t) => t.id));
      const next = current.map((t) => (ids.has(t.id) ? { ...t, ownerId: "you" as const } : t));
      territoriesRef.current = next;
      setTerritories(next);
      const first = stolen[0];
      const from = RUNNER_PROFILES[first.ownerId].name.split(" ")[0];
      r.captured = [...r.captured, { name: first.name, areaKm2: area, from }];
      setHighlightId(first.id);
      showMoment({ kind: "capture", title: `${first.name} is yours`, detail: `Taken from ${from} · +${area.toFixed(2)} km²` });
      addTurfEvent({ targetId: first.ownerId, zoneName: first.name, action: "stole", pointsDelta: points });
    } else if (inside.length > 0) {
      setHighlightId(inside[0].id);
      showMoment({ kind: "split", title: "Defended", detail: inside[0].name });
      addTurfEvent({ zoneName: inside[0].name, action: "defended", pointsDelta: 0 });
    } else {
      const id = `you-${now()}`;
      const name = `New Territory ${current.filter((t) => t.id.startsWith("you-")).length + 1}`;
      const next = [...current, { id, name, ownerId: "you" as const, path: loop }];
      territoriesRef.current = next;
      setTerritories(next);
      r.captured = [...r.captured, { name, areaKm2: area }];
      setHighlightId(id);
      showMoment({ kind: "capture", title: "New territory claimed", detail: `+${area.toFixed(2)} km² of APU is yours` });
      addTurfEvent({ zoneName: name, action: "captured", pointsDelta: points });
    }
  }

  /** A closed loop around a battle's territory is one lap for you, up to the daily cap. */
  function scoreBattleLaps(insideIds: Set<string>) {
    const hits = battlesRef.current.filter((b) => insideIds.has(b.territoryId));
    if (hits.length === 0) return;
    const next = battlesRef.current.map((b) => {
      if (!insideIds.has(b.territoryId)) return b;
      const shop = merchants.find((m) => m.id === b.merchantId)?.shopName ?? "Deal battle";
      if (b.yourLapsToday >= BATTLE_DAILY_LAP_CAP) {
        showMoment({ kind: "split", title: "Lap not counted", detail: `${BATTLE_DAILY_LAP_CAP}-lap limit today` });
        return b;
      }
      const before = yourStanding(b);
      const updated = { ...b, laps: { ...b.laps, you: (b.laps.you ?? 0) + 1 }, yourLapsToday: b.yourLapsToday + 1 };
      const after = yourStanding(updated)!;
      const passed = (Object.entries(b.laps) as [RunnerId, number][]).find(
        ([id, l]) => id !== "you" && l === (b.laps.you ?? 0)
      );
      const title = !before
        ? "You're in the battle!"
        : after.rank < before.rank && passed
        ? `You passed ${runners[passed[0]].name.split(" ")[0]}!`
        : `Lap ${updated.laps.you} counted`;
      showMoment({ kind: "battle", title, detail: `${shop} · now #${after.rank}` });
      return updated;
    });
    battlesRef.current = next;
    setBattles(next);
  }

  function addPoint(point: LatLng) {
    const r = runRef.current;
    if (!r || r.paused) return;
    const last = r.trail[r.trail.length - 1];
    if (last) r.distanceKm += distanceKm(last, point);
    r.trail = [...r.trail, point];
    if (r.distanceKm >= r.splitSecs.length + 1) {
      const split = r.seconds - r.splitStartSec;
      r.splitSecs = [...r.splitSecs, split];
      r.splitStartSec = r.seconds;
      showMoment({ kind: "split", title: `Km ${r.splitSecs.length}`, detail: `${formatSecPerKm(split)} /km` });
    }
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

  const nearApu = location.kind === "found" && distanceKm(location.position, APU_CENTER) <= APU_RADIUS_KM;

  function startRun(mode: "gps" | "demo") {
    const useGps = mode === "gps" && nearApu && location.kind === "found";
    const start = useGps && location.kind === "found" ? location.position : DEMO_RUN_LOOP[0];
    runRef.current = {
      source: useGps ? "gps" : "demo",
      paused: false,
      seconds: 0,
      distanceKm: 0,
      trail: [start],
      loopStart: 0,
      demoMeters: 0,
      captured: [],
      splitSecs: [],
      splitStartSec: 0,
    };
    beforeRunRef.current = { territories: territoriesRef.current, events: turfEvents, battles: battlesRef.current };
    publishRun();
    setShowPreRun(false);
    setOpenActivityId(null);
    setHighlightId(null);
    setSection("home");
    setFocus({ position: start, nonce: now() });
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

    const rest = r.distanceKm - r.splitSecs.length;
    const splitSecs = rest >= 0.05 ? [...r.splitSecs, r.seconds - r.splitStartSec] : r.splitSecs;
    const names = r.captured.map((c) => c.name);
    setDraft({
      title: names.length > 0 ? `Territory Run · ${names[0]}` : "Run around APU",
      distanceKm: r.distanceKm,
      durationSec: Math.round(r.seconds),
      paceStr: formatPace(r.seconds, r.distanceKm),
      avgHr: r.source === "demo" ? 152 : 0, // browsers can't read heart rate
      captured: r.captured,
      trail: r.trail,
      splitSecs,
    });
  }

  function saveRun(title: string) {
    if (!draft) return;
    const activity: RunActivity = {
      id: `act-${now()}`,
      runnerId: "you",
      title,
      timeAgo: "Just now",
      distanceKm: Number(draft.distanceKm.toFixed(2)),
      durationMin: Number((draft.durationSec / 60).toFixed(1)),
      paceStr: draft.paceStr,
      elevationM: Math.round(draft.distanceKm * 6),
      avgHr: draft.avgHr,
      splits: [],
      splitSecs: draft.splitSecs,
      zonesCaptured: draft.captured.map((c) => c.name),
      stolenFromName: draft.captured.find((c) => c.from)?.from,
      capturedKm2: Number(draft.captured.reduce((sum, c) => sum + c.areaKm2, 0).toFixed(2)),
      routePath: "",
      route: draft.trail,
      kudos: 0,
      kudosBy: [],
      comments: 0,
      likedByMe: false,
      wellbeingTag: "Territory run",
    };
    setActivities((prev) => [activity, ...prev]);
    setRunners((prev) => ({
      ...prev,
      you: { ...prev.you, weeklyKm: Number((prev.you.weeklyKm + draft.distanceKm).toFixed(1)) },
    }));
    setSessionKm((km) => km + draft.distanceKm);
    beforeRunRef.current = null;
    setDraft(null);
    setSection("feed");
    setOpenActivityId(activity.id);
    setJustSavedId(activity.id); // the run ends on a celebration, not a form (peak-end rule)
  }

  /** Discard right away, with Undo, instead of asking "are you sure?" (feedback-patterns). */
  function discardRun() {
    const kept = {
      draft,
      territories: territoriesRef.current,
      events: turfEvents,
      battles: battlesRef.current,
      before: beforeRunRef.current,
    };
    if (kept.before) {
      territoriesRef.current = kept.before.territories;
      setTerritories(kept.before.territories);
      setTurfEvents(kept.before.events);
      battlesRef.current = kept.before.battles;
      setBattles(kept.before.battles);
    }
    beforeRunRef.current = null;
    setDraft(null);
    setHighlightId(null);
    showToast("Run discarded", {
      action: {
        label: "Undo",
        onClick: () => {
          territoriesRef.current = kept.territories;
          setTerritories(kept.territories);
          setTurfEvents(kept.events);
          battlesRef.current = kept.battles;
          setBattles(kept.battles);
          beforeRunRef.current = kept.before;
          setDraft(kept.draft);
        },
      },
    });
  }

  // ---- Other actions -----------------------------------------------------

  function locateMe() {
    if (location.kind === "found") {
      setFocus({ position: location.position, nonce: now() });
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
    showToast("Pass saved. Show it at the counter", { icon: <CircleCheck /> });
  }

  function handleAddMerchantPromo(promo: MerchantPromo, battle?: DealBattle) {
    setMerchants((prev) => [promo, ...prev]);
    if (battle) setBattles((prev) => [battle, ...prev]);
    showToast(`${promo.shopName} is live on Perks`, { icon: <CircleCheck /> });
  }

  function jumpToTerritory(id: string) {
    const t = territories.find((x) => x.id === id);
    if (!t) return;
    setOpenActivityId(null);
    setSection("home");
    setFilter("everyone");
    setHighlightId(t.id);
    setFocus({ position: centroid(t.path), nonce: now() });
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
  const openActivity = activities.find((a) => a.id === openActivityId) ?? null;
  const expanded = !isRunning && (section !== "home" || openActivity !== null);
  const status = locationText(location);
  const livePace = run ? formatPace(run.seconds, run.distanceKm) : "--:--";
  const sheetTitle = isRunning ? "Running" : SHEET_TITLES[section];

  function goTo(next: Section) {
    setOpenActivityId(null);
    setSection(next);
    setJustSavedId(null);
  }

  const tab = (item: { id: Section; label: string; icon: React.ReactNode }) => {
    const active = section === item.id && !openActivity;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => goTo(item.id)}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-12 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 text-caption transition [&_svg]:size-6 ${
          active ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {item.icon}
        {item.label}
      </button>
    );
  };

  return (
    <IPhone16ProMaxShell
      isRunning={isRunning}
      livePace={livePace}
      liveSeconds={Math.floor(run?.seconds ?? 0)}
      zonesCapturedThisRun={run?.captured.length ?? 0}
      onTapDynamicIsland={() => goTo("home")}
    >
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

      {!expanded && (
        <>
          <div className="pointer-events-none absolute top-14 right-16 left-3 z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-footnote font-medium shadow-sm ring-1 ring-foreground/10">
              {status.ok ? (
                <LocateFixed className="size-4 text-success" />
              ) : (
                <LocateOff className="size-4 text-muted-foreground" />
              )}
              {status.text}
            </span>
          </div>
          <div className="absolute top-14 right-3 z-10 flex flex-col gap-2">
            <Button variant="outline" size="icon-lg" onClick={locateMe} aria-label="Show my location" className="size-11 rounded-full shadow-md">
              <LocateFixed className="size-5" />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              onClick={() => setView3d((v) => !v)}
              aria-label={view3d ? "Switch to flat map" : "Switch to 3D buildings"}
              aria-pressed={view3d}
              className={`size-11 rounded-full text-footnote font-bold shadow-md ${
                view3d ? "border-foreground bg-foreground text-background hover:bg-foreground/85 hover:text-background" : ""
              }`}
            >
              3D
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              onClick={() => setShowWellbeingModal(true)}
              aria-label="Care Hub"
              className="size-11 rounded-full text-care shadow-md"
            >
              <HeartPulse className="size-5" />
            </Button>
          </div>
        </>
      )}

      <RunMomentCard moment={moment} />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Bottom sheet */}
      <div
        className={`absolute inset-x-2 bottom-5 z-20 flex flex-col overflow-hidden rounded-[28px] bg-background shadow-[0_-10px_40px_rgba(15,23,42,0.18)] ring-1 ring-foreground/10 ${
          expanded ? "top-12" : ""
        }`}
      >
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border" />

        {openActivity && !isRunning ? (
          <div className="flex min-h-0 flex-1 flex-col pt-1">
            <ActivityDetail
              act={openActivity}
              runners={runners}
              justSaved={justSavedId === openActivity.id}
              onBack={() => {
                setOpenActivityId(null);
                setJustSavedId(null);
              }}
              onToggleKudos={() => handleToggleKudos(openActivity.id)}
            />
          </div>
        ) : (
          <>
            <header className="flex shrink-0 items-center justify-between px-4 pt-2 pb-3">
              {section === "home" && !isRunning ? (
                <h1 className="text-title1 font-extrabold tracking-tight">
                  Pao<span className="text-brand">La</span>
                </h1>
              ) : (
                <h1 className="text-title1 font-bold tracking-tight">{sheetTitle}</h1>
              )}
              {!isRunning && (
                <button
                  type="button"
                  onClick={() => goTo("you")}
                  aria-label="Your profile"
                  aria-current={section === "you" ? "page" : undefined}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full"
                >
                  <RunnerAvatar
                    runner={runners.you}
                    showLive={false}
                    className={`size-9 ${section === "you" ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
                  />
                </button>
              )}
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
              <div className="space-y-4 px-4 pb-3">
                <div role="radiogroup" aria-label="Show territory" className="grid grid-cols-2 rounded-full bg-muted p-1">
                  {(
                    [
                      { id: "everyone", label: "Everyone" },
                      { id: "mine", label: `Mine · ${yourAreaKm2.toFixed(2)} km²` },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={filter === opt.id}
                      onClick={() => setFilter(opt.id)}
                      className={`h-9 cursor-pointer rounded-full text-footnote font-medium transition ${
                        filter === opt.id ? "bg-background font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  {centerTerritory ? (
                    <RunnerAvatar runner={runners[centerTerritory.ownerId]} size="lg" className="size-12" />
                  ) : (
                    <span className="size-12 shrink-0 rounded-full border-2 border-dashed border-border" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-body font-semibold">
                      {centerTerritory ? centerTerritory.name : "Unclaimed ground"}
                    </div>
                    <div className="truncate text-footnote text-muted-foreground">
                      {centerTerritory
                        ? centerTerritory.ownerId === "you"
                          ? "Yours. Keep running it to hold it"
                          : `Held by ${runners[centerTerritory.ownerId].name}`
                        : "Run a loop around it to claim it"}
                    </div>
                  </div>
                  {centerTerritory && (
                    <div className="shrink-0 text-right">
                      <div className="text-title3 font-bold tabular-nums">{areaKm2(centerTerritory.path).toFixed(2)}</div>
                      <div className="text-caption text-muted-foreground">km²</div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                {section === "feed" && (
                  <FeedTab
                    activities={activities}
                    runners={runners}
                    onToggleKudos={handleToggleKudos}
                    onOpenActivity={setOpenActivityId}
                    onOpenRun={() => setShowPreRun(true)}
                  />
                )}
                {section === "leaderboard" && (
                  <LeaderboardTab runners={runners} territories={territories} events={turfEvents} />
                )}
                {section === "perks" && (
                  <PerksTab
                    merchants={merchants}
                    battles={battles}
                    territories={territories}
                    runners={runners}
                    onClaimPromo={handleClaimPromo}
                    onAddMerchantPromo={handleAddMerchantPromo}
                    onJumpToTerritory={jumpToTerritory}
                  />
                )}
                {section === "you" && (
                  <ProfileTab
                    you={runners.you}
                    activities={activities}
                    onOpenActivity={setOpenActivityId}
                    territories={territories}
                    extraTodayKm={sessionKm}
                    onOpenCare={() => setShowWellbeingModal(true)}
                  />
                )}
              </div>
            )}
          </>
        )}

        {!isRunning && (
          <nav aria-label="Main" className="flex shrink-0 items-center border-t border-border px-1 pt-1 pb-2">
            {NAV_LEFT.map(tab)}
            <div className="flex flex-1 justify-center">
              <button
                type="button"
                onClick={() => setShowPreRun(true)}
                aria-label="Record a run"
                className="flex size-14 cursor-pointer items-center justify-center rounded-full bg-brand text-white shadow-[0_6px_20px_rgba(252,76,2,0.45)] transition active:scale-95"
              >
                <Play className="ml-0.5 size-6 fill-current" />
              </button>
            </div>
            {NAV_RIGHT.map(tab)}
          </nav>
        )}
      </div>

      {showPreRun && (
        <PhoneSheet
          title="Ready to run?"
          eyebrow="Record"
          onClose={() => setShowPreRun(false)}
          footer={
            <div className="space-y-2">
              {nearApu ? (
                <Button size="lg" className="h-12 w-full rounded-full text-callout" onClick={() => startRun("gps")}>
                  <Play className="fill-current" /> Start run
                </Button>
              ) : null}
              <Button
                size="lg"
                variant={nearApu ? "ghost" : "default"}
                className="h-12 w-full rounded-full text-callout"
                onClick={() => startRun("demo")}
              >
                {nearApu ? "Try a demo lap instead" : <><Play className="fill-current" /> Start demo lap</>}
              </Button>
            </div>
          }
        >
          <div className="space-y-4 pb-2">
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
              {nearApu ? <LocateFixed className="size-5 shrink-0 text-success" /> : <LocateOff className="size-5 shrink-0 text-muted-foreground" />}
              <div>
                <div className="text-callout font-semibold">{nearApu ? "GPS ready" : "No GPS run here"}</div>
                <div className="text-footnote text-muted-foreground">
                  {nearApu ? status.text : "Real runs need your phone inside the APU play area. Try the demo lap to see how capture works."}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3 px-1">
              <Flag className="mt-0.5 size-5 shrink-0 text-primary" />
              <p className="text-callout text-muted-foreground">
                Run a closed loop. Everything inside it becomes your territory, even if a rival held it.
              </p>
            </div>
          </div>
        </PhoneSheet>
      )}

      {showWellbeingModal && (
        <WellbeingModal
          services={WELLBEING_SERVICES}
          onClose={() => setShowWellbeingModal(false)}
          onJumpToWellbeingMap={() => goTo("home")}
        />
      )}

      {draft && <SaveRunScreen draft={draft} onSave={saveRun} onDiscard={discardRun} />}
    </IPhone16ProMaxShell>
  );
}
