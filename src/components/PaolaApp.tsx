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
import { ChatSheet, type ChatMessage } from "@/components/paola/ChatSheet";
import ProfileTab, { YourRun } from "@/components/ProfileTab";
import SaveRunScreen, { RunDraft } from "@/components/SaveRunScreen";
import IPhone16ProMaxShell from "@/components/IPhone16ProMaxShell";
import PlayMap, { PerkPin } from "@/components/PlayMap";
import RunSheet from "@/components/RunSheet";
import FeedTab from "@/components/FeedTab";
import LeaderboardTab from "@/components/LeaderboardTab";
import PerksTab from "@/components/MerchantsTab";
import WellbeingModal from "@/components/WellbeingModal";
import JoinCard from "@/components/JoinCard";
import {
  CHAT_STARTERS,
  FEED_RUNNERS,
  FEED_SAMPLES,
  MAP_SAMPLE_TERRITORIES,
  sampleReply,
} from "@/data/feedSamples";
import {
  BATTLE_DAILY_LAP_CAP,
  INITIAL_BATTLES,
  INITIAL_MERCHANTS,
  RUNNER_PROFILES,
  WELLBEING_SERVICES,
} from "@/data/mockData";
import {
  APU_3D_RADIUS_KM,
  APU_CENTER,
  APU_RADIUS_KM,
  LatLng,
  areaKm2,
  centroid,
  distanceKm,
  isInside,
} from "@/data/apuPlayArea";
import {
  APU_NORTH_LOOP,
  DEMO_RUN_LOOP,
  INITIAL_TERRITORIES,
  RunnerId,
  Territory,
} from "@/data/territories";
import { LocationState, useGeolocation } from "@/hooks/useGeolocation";
import { LiveStatus, useLiveWorld } from "@/hooks/useLiveWorld";
import { findClosedLoop, pointAlongLoop } from "@/lib/loopCapture";
import { yourStanding } from "@/lib/battles";
import { formatPace, formatSecPerKm } from "@/lib/runStats";
import { YOU, buildView, thinRoute } from "@/lib/worldView";
import { DealBattle, MerchantPromo, RunActivity, RunnerFriend } from "@/types/paola";

type Section = "home" | "feed" | "leaderboard" | "perks" | "you";

interface ActiveRun {
  source: "gps" | "demo";
  paused: boolean;
  /** When the run started (ms since 1970). */
  startedAt: number;
  seconds: number;
  distanceKm: number;
  trail: LatLng[];
  /** When each trail point was recorded (ms since 1970); the server checks loop timing. */
  times: number[];
  /** Trail index after the last capture; only later points can close a new loop. */
  loopStart: number;
  demoMeters: number;
  /** The road loop a demo lap follows, and its name. */
  demoLoop: LatLng[];
  demoName: string;
  captured: { name: string; areaKm2: number; from?: string }[];
  /** Seconds for each finished km, and the run clock when the current km began. */
  splitSecs: number[];
  splitStartSec: number;
}

/**
 * Demo laps rotate through real road loops near APU (traced from OpenStreetMap),
 * so each demo runs a different path. All under ~2 km, so a lap takes under a minute.
 */
const DEMO_LOOPS = [
  // First: just the block around the APU building, so the capture lands right on APU.
  { name: "APU Campus North", path: APU_NORTH_LOOP },
  ...["jalil-perkasa", "jalan-pasai", "serdang-perdana"]
    .map((id) => INITIAL_TERRITORIES.find((t) => t.id === id))
    .filter((t): t is Territory => t !== undefined)
    .map((t) => ({ name: t.name, path: t.path })),
];

/** Your ground is green on the map, so it stands out from every other runner's colour. */
const YOUR_TERRITORY_COLOR = "#16A34A";

const TICK_MS = 250;
const DEMO_SPEED_MPS = 3.4; // about 4:54 per km
const DEMO_FAST_FORWARD = 12; // one demo lap of APU takes about 45 seconds
const MIN_GPS_STEP_M = 5;
const MAX_GPS_ACCURACY_M = 35;
/** Demo laps capture for real only in local testing (see README). */
const DEMO_CAPTURES = process.env.NEXT_PUBLIC_PAOLA_DEMO_CAPTURES === "1";

const LIVE_BADGE: Record<LiveStatus, { label: string; dot: string }> = {
  live: { label: "Live", dot: "bg-success" },
  connecting: { label: "Connecting", dot: "bg-warning animate-pulse" },
  offline: { label: "Offline", dot: "bg-danger" },
};

/**
 * Deal Battles and Perks are still sample data: they run on the sample
 * territories and sample runners. Nothing in them is credited to you until you
 * actually run a battle loop: sample loops "held by you" go to a sample
 * runner, and your sample laps start at zero.
 */
const BATTLE_ZONES: Territory[] = INITIAL_TERRITORIES.map((t) =>
  t.ownerId === YOU ? { ...t, ownerId: "dev" } : t
);
const STARTING_BATTLES: DealBattle[] = INITIAL_BATTLES.map((b) => ({
  ...b,
  laps: Object.fromEntries(Object.entries(b.laps).filter(([id]) => id !== YOU)),
  yourLapsToday: 0,
}));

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
  const [merchants, setMerchants] = useState<MerchantPromo[]>(INITIAL_MERCHANTS);
  const [battles, setBattles] = useState<DealBattle[]>(STARTING_BATTLES);
  /** Activities you gave kudos to (kept on this phone). */
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  /** Titles you gave your saved runs (the server keeps the run, this phone keeps the name). */
  const [titles, setTitles] = useState<Record<string, string>>({});
  /** Demo laps aren't sent to the server; they show in your feed on this phone only. */
  const [localActivities, setLocalActivities] = useState<RunActivity[]>([]);
  /** Ground claimed by demo laps: shown on this phone only, not saved, never sent to the server. */
  const [demoTerritories, setDemoTerritories] = useState<Territory[]>([]);
  const demoRunsRef = useRef(0);
  /** Chats with feed runners, by runner id (kept on this phone). */
  const [chats, setChats] = useState<Record<string, ChatMessage[]>>({});
  const [chatWith, setChatWith] = useState<string | null>(null);
  const [typingFor, setTypingFor] = useState<string | null>(null);
  const messageIdRef = useRef(0);
  /** A clock for "5m ago" labels, ticking every 30 s. */
  const [clock, setClock] = useState(0);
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
  /** Demo laps you saved on this phone, for your profile totals. */
  const [localRuns, setLocalRuns] = useState<YourRun[]>([]);

  const location = useGeolocation();
  const live = useLiveWorld();
  const joined = live.world.meId !== null;
  const runRef = useRef<ActiveRun | null>(null);
  /** The finished run waiting on the save screen: what gets sent to the server. */
  const finishedRef = useRef<{ source: ActiveRun["source"]; seconds: number; trail: LatLng[] } | null>(null);
  const captureShownUntil = useRef(0);
  /** Battle laps from before the run, restored if the run is discarded. */
  const beforeRunRef = useRef<{ battles: DealBattle[] } | null>(null);
  const battlesRef = useRef(battles);
  useEffect(() => {
    battlesRef.current = battles;
  }, [battles]);

  useEffect(() => {
    const tick = () => setClock(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  // Territories, runners, the feed and turf events all come live from the server.
  const view = useMemo(() => buildView(live.world, clock, liked), [live.world, clock, liked]);
  const { territories, runners, events: turfEvents } = view;
  const activities = useMemo(
    () => [
      ...localActivities.map((a) => ({ ...a, likedByMe: liked.has(a.id), kudos: liked.has(a.id) ? 1 : 0 })),
      ...view.activities.map((a) => (titles[a.id] ? { ...a, title: titles[a.id] } : a)),
    ],
    [localActivities, view.activities, liked, titles]
  );
  /** The Feed adds sample runs from runners around APU; the map and Ranks stay live-only. */
  const feedActivities = useMemo(
    () => [
      ...activities,
      ...FEED_SAMPLES.map((a) => ({ ...a, likedByMe: liked.has(a.id), kudos: a.kudos + (liked.has(a.id) ? 1 : 0) })),
    ],
    [activities, liked]
  );
  const feedRunners = useMemo(() => ({ ...FEED_RUNNERS, ...runners }), [runners]);
  const canChat = (runnerId: string) => runnerId in FEED_RUNNERS;
  const ownerColors = useMemo(
    () => ({
      ...Object.fromEntries(Object.values(feedRunners).map((r) => [r.id, r.color])),
      [YOU]: YOUR_TERRITORY_COLOR,
    }),
    [feedRunners]
  );
  /** The map: live territories plus sample ones (e.g. Vince's Stadium Ring) where nobody has captured for real. */
  const mapTerritories = useMemo(
    () => [
      ...territories,
      ...demoTerritories,
      ...MAP_SAMPLE_TERRITORIES.filter(
        (s) => ![...territories, ...demoTerritories].some((t) => isInside(centroid(s.path), t.path))
      ),
    ],
    [territories, demoTerritories]
  );
  const you: RunnerFriend | undefined = runners[YOU];
  /** Your saved runs: live ones from the server plus demo laps on this phone. */
  const yourRuns = useMemo<YourRun[]>(
    () => [
      ...live.world.runs
        .filter((r) => r.runnerId === live.world.meId)
        .map((r) => ({ at: r.endedAt, km: r.distanceKm, sec: r.seconds })),
      ...localRuns,
    ],
    [live.world.runs, live.world.meId, localRuns]
  );
  /** Your longest saved run that counts for perks: GPS runs (demo laps only in local test mode). */
  const bestSavedKm = useMemo(
    () =>
      Math.max(
        0,
        ...live.world.runs.filter((r) => r.runnerId === live.world.meId).map((r) => r.distanceKm),
        ...(DEMO_CAPTURES ? localRuns.map((r) => r.km) : [])
      ),
    [live.world.runs, live.world.meId, localRuns]
  );
  /** Sample battle runners, plus you once you've joined. */
  const battleRunners = useMemo(
    () => (you ? { ...RUNNER_PROFILES, [YOU]: you } : RUNNER_PROFILES),
    [you]
  );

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
    const wait = m.kind === "battle" || m.kind === "perk" ? Math.max(0, captureShownUntil.current - now()) : 0;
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

  /**
   * A closed loop: the server decides what it captures, for everyone. Laps of
   * a sample Deal Battle loop are scored here on the phone.
   */
  function captureLoop(loop: LatLng[], times: number[]) {
    const r = runRef.current;
    if (!r) return;
    const area = areaKm2(loop);
    // Battle laps are scored after the capture card, so the two peaks don't collide.
    const battleIds = new Set(BATTLE_ZONES.filter((t) => isInside(centroid(t.path), loop)).map((t) => t.id));

    if (r.source === "demo" && !DEMO_CAPTURES) {
      const id = `demo-${now()}`;
      setDemoTerritories((prev) => [...prev, { id, name: r.demoName, ownerId: YOU, path: loop }]);
      r.captured = [...r.captured, { name: r.demoName, areaKm2: area }];
      if (runRef.current === r) publishRun();
      setHighlightId(id);
      const taken = mapTerritories.find((t) => t.ownerId !== YOU && isInside(centroid(t.path), loop));
      const from = taken ? feedRunners[taken.ownerId]?.name.split(" ")[0] : undefined;
      showMoment(
        taken
          ? { kind: "capture", title: `${taken.name} is yours`, detail: `${from ? `Taken from ${from} · ` : ""}+${area.toFixed(2)} km² · demo lap, not saved` }
          : { kind: "capture", title: "New territory claimed", detail: `+${area.toFixed(2)} km² · demo lap, not saved` }
      );
      scoreBattleLaps(battleIds);
      return;
    }
    live
      .submitCapture(
        loop.map((p, i) => ({ ...p, t: times[i] })),
        r.source === "demo"
      )
      .then((res) => {
        setHighlightId(res.territoryId);
        if (res.kind === "defended") {
          showMoment({ kind: "split", title: "Defended", detail: res.territoryName });
          return;
        }
        const from = res.fromName?.split(" ")[0];
        r.captured = [...r.captured, { name: res.territoryName, areaKm2: res.areaKm2, from }];
        if (runRef.current === r) publishRun();
        showMoment(
          res.kind === "stole"
            ? {
                kind: "capture",
                title: `${res.territoryName} is yours`,
                detail: `${from ? `Taken from ${from} · ` : ""}+${res.areaKm2.toFixed(2)} km²`,
              }
            : { kind: "capture", title: "New territory claimed", detail: `+${res.areaKm2.toFixed(2)} km² of APU is yours` }
        );
      })
      .catch((err: Error) => showToast(`Loop not counted. ${err.message}`))
      .finally(() => scoreBattleLaps(battleIds));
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
        ? `You passed ${battleRunners[passed[0]]?.name.split(" ")[0] ?? "a rival"}!`
        : `Lap ${updated.laps.you} counted`;
      showMoment({ kind: "battle", title, detail: `${shop} · now #${after.rank}` });
      return updated;
    });
    battlesRef.current = next;
    setBattles(next);
  }

  /** When this run passes a perk's distance, celebrate it (or, on a demo lap, preview it). */
  function announcePerks(r: ActiveRun, before: number) {
    const counts = r.source === "gps" || DEMO_CAPTURES;
    for (const m of merchants) {
      if (m.unlockKm === undefined || bestSavedKm >= m.unlockKm) continue;
      if (before >= m.unlockKm || r.distanceKm < m.unlockKm) continue;
      showMoment(
        counts
          ? { kind: "perk", title: "Perk unlocked", detail: `${m.shopName} · ${m.productTitle}` }
          : { kind: "perk", title: "Demo lap: perk preview", detail: `Real runs unlock ${m.shopName} ${m.discountBadge.toLowerCase()}` }
      );
    }
  }

  function addPoint(point: LatLng, time: number) {
    const r = runRef.current;
    if (!r || r.paused) return;
    const last = r.trail[r.trail.length - 1];
    const before = r.distanceKm;
    if (last) r.distanceKm += distanceKm(last, point);
    r.trail = [...r.trail, point];
    r.times = [...r.times, time];
    announcePerks(r, before);
    if (r.distanceKm >= r.splitSecs.length + 1) {
      const split = r.seconds - r.splitStartSec;
      r.splitSecs = [...r.splitSecs, split];
      r.splitStartSec = r.seconds;
      showMoment({ kind: "split", title: `Km ${r.splitSecs.length}`, detail: `${formatSecPerKm(split)} /km` });
    }
    const loop = findClosedLoop(r.trail, r.loopStart);
    if (loop) {
      r.loopStart = r.trail.length - 1;
      captureLoop(loop, r.times.slice(r.times.length - loop.length));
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
      addPoint(pointAlongLoop(r.demoLoop, r.demoMeters), r.startedAt + r.seconds * 1000);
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
    addPoint(loc.position, Date.now());
  });

  useEffect(() => {
    onGpsFix(location);
  }, [location]);

  const nearApu = location.kind === "found" && distanceKm(location.position, APU_CENTER) <= APU_RADIUS_KM;

  function startRun(mode: "gps" | "demo") {
    if (!joined) {
      setShowPreRun(false);
      goTo("home");
      showToast("Pick a runner name first, then start your run");
      return;
    }
    const useGps = mode === "gps" && nearApu && location.kind === "found";
    const demo = useGps ? null : DEMO_LOOPS[demoRunsRef.current++ % DEMO_LOOPS.length] ?? { name: "APU Campus Loop", path: DEMO_RUN_LOOP };
    const start = useGps && location.kind === "found" ? location.position : demo!.path[0];
    const startedAt = now();
    runRef.current = {
      source: useGps ? "gps" : "demo",
      paused: false,
      startedAt,
      seconds: 0,
      distanceKm: 0,
      trail: [start],
      times: [startedAt],
      loopStart: 0,
      demoMeters: 0,
      demoLoop: demo?.path ?? DEMO_RUN_LOOP,
      demoName: demo?.name ?? "New Territory",
      captured: [],
      splitSecs: [],
      splitStartSec: 0,
    };
    beforeRunRef.current = { battles: battlesRef.current };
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
    finishedRef.current = { source: r.source, seconds: r.seconds, trail: r.trail };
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
    const finished = finishedRef.current;
    finishedRef.current = null;
    beforeRunRef.current = null;
    setDraft(null);
    setSection("feed");

    // GPS runs are saved on the server, so every runner sees them in the feed.
    if (finished && (finished.source === "gps" || DEMO_CAPTURES) && draft.distanceKm >= 0.01) {
      live
        .submitRun({
          distanceKm: draft.distanceKm,
          seconds: Math.max(1, Math.round(finished.seconds)),
          captured: draft.captured.map((c) => c.name),
          route: thinRoute(finished.trail),
        })
        .then((saved) => {
          setTitles((prev) => ({ ...prev, [saved.id]: title }));
          setOpenActivityId(saved.id);
          setJustSavedId(saved.id); // the run ends on a celebration, not a form (peak-end rule)
        })
        .catch((err: Error) => showToast(`Run not saved. ${err.message}`));
      return;
    }

    // Demo laps stay on this phone.
    const activity: RunActivity = {
      id: `act-${now()}`,
      runnerId: YOU,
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
    setLocalActivities((prev) => [activity, ...prev]);
    setLocalRuns((prev) => [...prev, { at: now(), km: draft.distanceKm, sec: draft.durationSec }]);
    setOpenActivityId(activity.id);
    setJustSavedId(activity.id); // the run ends on a celebration, not a form (peak-end rule)
  }

  /**
   * Discard right away, with Undo, instead of asking "are you sure?" (feedback-patterns).
   * The run isn't saved; ground captured during it is already live for everyone, so it stays.
   */
  function discardRun() {
    const kept = {
      draft,
      finished: finishedRef.current,
      battles: battlesRef.current,
      before: beforeRunRef.current,
    };
    if (kept.before) {
      battlesRef.current = kept.before.battles;
      setBattles(kept.before.battles);
    }
    beforeRunRef.current = null;
    finishedRef.current = null;
    setDraft(null);
    setHighlightId(null);
    showToast(kept.draft?.captured.length ? "Run discarded. Ground you captured stays yours" : "Run discarded", {
      action: {
        label: "Undo",
        onClick: () => {
          battlesRef.current = kept.battles;
          setBattles(kept.battles);
          beforeRunRef.current = kept.before;
          finishedRef.current = kept.finished;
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
    setLiked((prev) => {
      const next = new Set(prev);
      if (!next.delete(activityId)) next.add(activityId);
      return next;
    });
  }

  /** Sends a chat message; feed runners answer after a short pause. */
  function sendChat(runnerId: string, text: string) {
    const mine: ChatMessage = { id: ++messageIdRef.current, from: "me", text };
    setChats((prev) => ({ ...prev, [runnerId]: [...(prev[runnerId] ?? []), mine] }));
    const reply = sampleReply(runnerId, text);
    if (!reply) return;
    setTypingFor(runnerId);
    setTimeout(() => {
      const theirs: ChatMessage = { id: ++messageIdRef.current, from: "them", text: reply };
      setChats((prev) => ({ ...prev, [runnerId]: [...(prev[runnerId] ?? []), theirs] }));
      setTypingFor((cur) => (cur === runnerId ? null : cur));
    }, 1400);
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
    const t = territories.find((x) => x.id === id) ?? BATTLE_ZONES.find((x) => x.id === id);
    if (!t) return;
    setOpenActivityId(null);
    setSection("home");
    setFilter("everyone");
    setHighlightId(t.id);
    setFocus({ position: centroid(t.path), nonce: now() });
  }

  // ---- Derived values ----------------------------------------------------

  const visibleTerritories = useMemo(
    () => (filter === "mine" ? [...territories.filter((t) => t.ownerId === YOU), ...demoTerritories] : mapTerritories),
    [filter, territories, demoTerritories, mapTerritories]
  );
  const centerTerritory = useMemo(
    () => mapTerritories.find((t) => isInside(mapCenter, t.path)) ?? null,
    [mapTerritories, mapCenter]
  );
  const yourTerritories = territories.filter((t) => t.ownerId === YOU);
  const liveRunKm = run && (run.source === "gps" || DEMO_CAPTURES) ? run.distanceKm : 0;
  const bestRunKm = Math.max(bestSavedKm, liveRunKm);
  // Rebuild the pins only when a perk actually unlocks, not on every GPS tick.
  const unlockedPerks = merchants
    .filter((m) => m.unlockKm !== undefined && bestRunKm >= m.unlockKm)
    .map((m) => m.id)
    .join(",");
  const perkPins = useMemo<PerkPin[]>(
    () =>
      merchants
        .filter((m) => m.position && m.unlockKm !== undefined)
        .map((m) => ({ id: m.id, name: m.shopName, position: m.position!, unlocked: unlockedPerks.split(",").includes(m.id) })),
    [merchants, unlockedPerks]
  );
  const yourAreaKm2 = [...yourTerritories, ...demoTerritories].reduce((sum, t) => sum + areaKm2(t.path), 0);
  const openActivity = feedActivities.find((a) => a.id === openActivityId) ?? null;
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
        ownerColors={ownerColors}
        highlightId={highlightId}
        location={location}
        runner={run?.source === "demo" ? run.trail[run.trail.length - 1] : null}
        trail={run?.trail ?? []}
        focus={focus}
        view3d={view3d}
        onCenterChange={setMapCenter}
        on3dZoneChange={(inside) => {
          if (!inside && view3d) showToast(`3D buildings show within ${APU_3D_RADIUS_KM} km of APU`);
        }}
        perkPins={perkPins}
        onPerkClick={() => goTo("perks")}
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
              runners={feedRunners}
              onChat={canChat(openActivity.runnerId) ? () => setChatWith(openActivity.runnerId) : undefined}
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
                <div className="flex items-center gap-2">
                  <h1 className="text-title1 font-extrabold tracking-tight">
                    Pao<span className="text-brand">La</span>
                  </h1>
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-caption font-medium text-muted-foreground"
                  >
                    <span className={`size-2 rounded-full ${LIVE_BADGE[live.world.status].dot}`} />
                    {LIVE_BADGE[live.world.status].label}
                  </span>
                </div>
              ) : (
                <h1 className="text-title1 font-bold tracking-tight">{sheetTitle}</h1>
              )}
              {!isRunning && you && (
                <button
                  type="button"
                  onClick={() => goTo("you")}
                  aria-label="Your profile"
                  aria-current={section === "you" ? "page" : undefined}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full"
                >
                  <RunnerAvatar
                    runner={you}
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
            ) : (section === "home" || section === "you") && !joined ? (
              <JoinCard
                disabled={live.world.status !== "live"}
                runnerCount={live.world.runners.length}
                onJoin={async (name) => {
                  await live.join(name);
                  showToast(`Welcome, ${name}. Tap Record and run a loop`, { icon: <CircleCheck /> });
                }}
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
                  {centerTerritory && feedRunners[centerTerritory.ownerId] ? (
                    <RunnerAvatar runner={feedRunners[centerTerritory.ownerId]} size="lg" className="size-12" />
                  ) : (
                    <span className="size-12 shrink-0 rounded-full border-2 border-dashed border-border" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-body font-semibold">
                      {centerTerritory ? centerTerritory.name : "Unclaimed ground"}
                    </div>
                    <div className="truncate text-footnote text-muted-foreground">
                      {centerTerritory
                        ? centerTerritory.ownerId === YOU
                          ? "Yours. Keep running it to hold it"
                          : `Held by ${feedRunners[centerTerritory.ownerId]?.name ?? "another runner"}`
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
                    activities={feedActivities}
                    runners={feedRunners}
                    onToggleKudos={handleToggleKudos}
                    onOpenActivity={setOpenActivityId}
                    onOpenRun={() => setShowPreRun(true)}
                    onChat={setChatWith}
                    canChat={canChat}
                  />
                )}
                {section === "leaderboard" && (
                  <LeaderboardTab runners={runners} territories={territories} events={turfEvents} />
                )}
                {section === "perks" && (
                  <PerksTab
                    merchants={merchants}
                    battles={battles}
                    territories={BATTLE_ZONES}
                    runners={battleRunners}
                    onClaimPromo={handleClaimPromo}
                    onAddMerchantPromo={handleAddMerchantPromo}
                    onJumpToTerritory={jumpToTerritory}
                    bestRunKm={bestRunKm}
                    onShowPlace={(position) => {
                      goTo("home");
                      setFocus({ position, nonce: now() });
                    }}
                  />
                )}
                {section === "you" && you && (
                  <ProfileTab
                    you={you}
                    runs={yourRuns}
                    now={clock}
                    activities={activities}
                    onOpenActivity={setOpenActivityId}
                    territories={territories}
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

      {chatWith && feedRunners[chatWith] && (
        <ChatSheet
          runner={feedRunners[chatWith]}
          meetup={FEED_SAMPLES.find((a) => a.runnerId === chatWith)?.meetup}
          messages={chats[chatWith] ?? []}
          typing={typingFor === chatWith}
          starters={CHAT_STARTERS}
          onSend={(text) => sendChat(chatWith, text)}
          onClose={() => setChatWith(null)}
        />
      )}
    </IPhone16ProMaxShell>
  );
}
