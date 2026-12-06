import { APU_CENTER, LatLng, areaKm2, distanceKm } from "@/data/apuPlayArea";
import { RUNNER_PROFILES } from "@/data/mockData";
import { INITIAL_TERRITORIES, type Territory } from "@/data/territories";
import { formatPace } from "@/lib/runStats";
import type { RunActivity, RunnerFriend } from "@/types/paola";

/*
 * Sample runs shown in the Feed (only there: not on the map or in Ranks), so a
 * newcomer opening PaoLa sees who runs near APU, when, and at what pace, and
 * can chat to them. Routes follow real places, traced from OpenStreetMap
 * outlines (© OpenStreetMap contributors, ODbL).
 */

const toPath = (points: [number, number][]): LatLng[] => points.map(([lat, lng]) => ({ lat, lng }));

/** A path around Bukit Jalil National Stadium (OSM way 24691651), about 1.05 km a lap. */
const STADIUM_RING = toPath([[3.05468, 101.690064], [3.054302, 101.690093], [3.053932, 101.690186], [3.05358, 101.690369], [3.05337, 101.690533], [3.053131, 101.690853], [3.053012, 101.691228], [3.053017, 101.691618], [3.053194, 101.692007], [3.053475, 101.692323], [3.053803, 101.692524], [3.054168, 101.692642], [3.054545, 101.69269], [3.054924, 101.692689], [3.055309, 101.692602], [3.055664, 101.692473], [3.055986, 101.692226], [3.056238, 101.691907], [3.05634, 101.691519], [3.056328, 101.691118], [3.056159, 101.690743], [3.05592, 101.69047], [3.055669, 101.690305], [3.055306, 101.69016], [3.054932, 101.690077], [3.05468, 101.690064]]);

/** A loop inside Taman Rekreasi Bukit Jalil (OSM way 104732875), about 1.7 km. */
const PARK_LOOP = toPath([[3.053789, 101.673165], [3.053194, 101.673485], [3.052403, 101.674139], [3.051555, 101.67449], [3.051034, 101.674508], [3.050724, 101.674536], [3.0504, 101.674554], [3.050323, 101.674715], [3.050472, 101.675388], [3.0505, 101.676192], [3.050441, 101.67647], [3.050403, 101.678107], [3.050878, 101.678065], [3.05158, 101.677608], [3.051983, 101.676983], [3.052358, 101.676565], [3.0525, 101.676466], [3.052386, 101.676169], [3.052624, 101.67609], [3.052441, 101.675627], [3.052533, 101.675436], [3.052861, 101.67531], [3.054619, 101.67463], [3.053937, 101.673204], [3.053789, 101.673165]]);

const loopOf = (id: string) => INITIAL_TERRITORIES.find((t) => t.id === id)?.path ?? [APU_CENTER];

/**
 * Sample territories shown on the map only (never in Ranks), matching the
 * sample runs above. A real capture over the same ground replaces them.
 */
export const MAP_SAMPLE_TERRITORIES: Territory[] = [
  { id: "sample-stadium-ring", name: "Stadium Ring", ownerId: "vince", path: STADIUM_RING },
  { id: "sample-apu-campus", name: "APU Campus Loop", ownerId: "aisha", path: loopOf("apu-campus") },
];

/** Length of a loop in km, including the leg back to the start. */
function loopKm(route: LatLng[]): number {
  let km = 0;
  for (let i = 1; i < route.length; i++) km += distanceKm(route[i - 1], route[i]);
  return km + distanceKm(route[route.length - 1], route[0]);
}

export const FEED_RUNNERS: Record<string, RunnerFriend> = {
  vince: {
    id: "vince",
    name: "Vince",
    handle: "@vince.runs",
    initials: "V",
    color: "#2563EB",
    weeklyKm: 12.6,
    avgPace: "7:05",
    zonesOwned: 1,
    streakDays: 3,
    status: "online",
    recentAction: "",
    paceClub: "Stadium loops, easy pace",
  },
  aisha: { ...RUNNER_PROFILES.aisha, status: "online" },
  meilin: { ...RUNNER_PROFILES.meilin, status: "online" },
  marcus: { ...RUNNER_PROFILES.marcus, status: "online" },
};

interface SampleRun {
  id: string;
  runnerId: keyof typeof FEED_RUNNERS;
  title: string;
  timeAgo: string;
  route: LatLng[];
  laps: number;
  secPerKm: number;
  territory: string;
  kudos: number;
  kudosBy: string[];
  meetup: string;
  photos?: string[];
}

const RUNS: SampleRun[] = [
  {
    id: "sample-vince-stadium",
    runnerId: "vince",
    title: "3 easy laps round the stadium",
    timeAgo: "35m ago",
    route: STADIUM_RING,
    laps: 3,
    secPerKm: 7 * 60 + 10,
    territory: "Stadium Ring",
    kudos: 14,
    kudosBy: ["aisha", "marcus"],
    meetup: "Runs Sat 6:30 pm from Gate 3 · walkers welcome",
    photos: ["/feed/vince-stadium.jpg", "/feed/vince-evening-run.jpg"],
  },
  {
    id: "sample-aisha-apu",
    runnerId: "aisha",
    title: "After-class loop round APU",
    timeAgo: "2h ago",
    route: loopOf("apu-campus"),
    laps: 1,
    secPerKm: 6 * 60 + 20,
    territory: "APU Campus Loop",
    kudos: 9,
    kudosBy: ["meilin"],
    meetup: "Weekdays 6:15 pm at the APU main gate · beginner pace",
  },
  {
    id: "sample-meilin-park",
    runnerId: "meilin",
    title: "Walk-jog in Bukit Jalil park",
    timeAgo: "Yesterday",
    route: PARK_LOOP,
    laps: 1,
    secPerKm: 8 * 60 + 40,
    territory: "Bukit Jalil Park Loop",
    kudos: 21,
    kudosBy: ["vince", "aisha"],
    meetup: "Sun 7:30 am at Pintu C · walk-jog, every pace welcome",
  },
  {
    id: "sample-marcus-pasai",
    runnerId: "marcus",
    title: "Tempo round Jalan Pasai",
    timeAgo: "2 days ago",
    route: loopOf("jalan-pasai"),
    laps: 2,
    secPerKm: 5 * 60 + 5,
    territory: "Jalan Pasai Loop",
    kudos: 6,
    kudosBy: ["vince"],
    meetup: "Tue and Thu 7 am · steady 5:00/km group",
  },
];

/** The sample runs as feed activities (newest first). */
export const FEED_SAMPLES: RunActivity[] = RUNS.map((r) => {
  const km = loopKm(r.route) * r.laps;
  const sec = km * r.secPerKm;
  return {
    id: r.id,
    runnerId: r.runnerId,
    title: r.title,
    timeAgo: r.timeAgo,
    distanceKm: Number(km.toFixed(2)),
    durationMin: sec / 60,
    paceStr: formatPace(sec, km),
    elevationM: Math.round(km * 4),
    avgHr: 0,
    splits: [],
    zonesCaptured: [r.territory],
    routePath: "",
    route: r.route,
    kudosBy: r.kudosBy,
    comments: 0,
    capturedKm2: Number(areaKm2(r.route).toFixed(2)),
    kudos: r.kudos,
    likedByMe: false,
    wellbeingTag: "Territory run",
    meetup: r.meetup,
    photos: r.photos,
  };
});

/** Starter questions a newcomer can tap in a chat. */
export const CHAT_STARTERS = ["Hi! I'm new. Can I join your next run?", "Is it OK if I walk some of it?", "What pace do you usually go?"];

/** Each sample runner's replies, picked by what you asked. */
const REPLIES: Record<string, { join: string; walk: string; pace: string; other: string }> = {
  vince: {
    join: "Of course! We meet Saturday 6:30 pm at Gate 3 of the stadium. Just look for the blue shirts 👋",
    walk: "Totally fine, a few of us walk-jog. Nobody gets left behind, we loop back for everyone.",
    pace: "Easy, around 7:00/km. It's more about chatting than racing.",
    other: "Haha nice. See you at the stadium this Saturday?",
  },
  aisha: {
    join: "Yes! Weekdays 6:15 pm at the APU main gate, right after class. Bring water!",
    walk: "Sure, we keep it beginner pace and stop at the halfway corner.",
    pace: "About 6:20/km, but we wait for everyone.",
    other: "See you at the main gate one evening 😊",
  },
  meilin: {
    join: "Yes please! Sunday 7:30 am at Pintu C, Bukit Jalil park. It's a walk-jog group.",
    walk: "That's literally our thing, walk-jog the whole way if you like.",
    pace: "Slow, 8:00–9:00/km. Very chill.",
    other: "Come join us on Sunday, it's a nice crowd.",
  },
  marcus: {
    join: "Sure, Tue and Thu 7 am. We split into a 5:00 group and an easier group.",
    walk: "The easier group goes at your pace, no stress.",
    pace: "Front group 5:00/km, easier group around 6:30.",
    other: "Cool, ping me before Tuesday.",
  },
};

/** A friendly reply from a sample runner, matched loosely to your message. */
export function sampleReply(runnerId: string, message: string): string | null {
  const r = REPLIES[runnerId];
  if (!r) return null;
  const m = message.toLowerCase();
  if (/walk|slow|beginner|new to/.test(m)) return r.walk;
  if (/pace|fast|speed|how quick/.test(m)) return r.pace;
  if (/join|come|when|where|time|meet/.test(m)) return r.join;
  return r.other;
}
