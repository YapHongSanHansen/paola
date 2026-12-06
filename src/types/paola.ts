import type { LatLng } from "@/data/apuPlayArea";

/** A runner id from the server. "you" is the runner on this phone; "neutral" marks unowned mock zones. */
export type OwnerId = string;

export type TabKey = "feed" | "map" | "run" | "leaderboard" | "merchants";

export interface RunnerFriend {
  id: OwnerId;
  name: string;
  handle: string;
  initials: string;
  color: string;
  weeklyKm: number;
  avgPace: string;
  zonesOwned: number;
  streakDays: number;
  status: "running" | "online" | "resting";
  recentAction: string;
  paceClub: string;
}

export interface TerritoryZone {
  id: string;
  name: string;
  district: string;
  points: string; // SVG polygon points inside 440x480 viewBox
  center: [number, number];
  ownerId: OwnerId;
  captureProgress: number; // 0-100
  pointsValue: number;
  contested: boolean;
  defenseHoursLeft: number;
  requiredPace: string; // Benchmark pace to steal easily
  wellbeingStop?: {
    label: string;
    kind: "hydration" | "aed" | "stretch" | "club";
  };
  merchantId?: string;
}

export interface RunActivity {
  id: string;
  runnerId: OwnerId;
  title: string;
  timeAgo: string;
  distanceKm: number;
  durationMin: number;
  paceStr: string;
  elevationM: number;
  avgHr: number;
  splits: number[]; // sec per km delta or pace bars
  zonesCaptured: string[];
  stolenFromName?: string;
  routePath: string;
  /** Real GPS route, drawn to scale. Falls back to `routePath` when missing. */
  route?: LatLng[];
  /** Seconds taken for each kilometre; the last entry may be a partial km. */
  splitSecs?: number[];
  /** Runners who gave kudos, newest first (excluding you). */
  kudosBy?: Exclude<OwnerId, "neutral">[];
  comments?: number;
  /** Territory area won on this run, in km². */
  capturedKm2?: number;
  /** Day label for the training log, e.g. "Today", "Tue". */
  dayLabel?: string;
  /** Photos from the run (URLs under public/). */
  photos?: string[];
  /** When and where this runner usually runs, for newcomers, e.g. "Sat 6:30 pm · walkers welcome". */
  meetup?: string;
  kudos: number;
  likedByMe: boolean;
  wellbeingTag: string;
}

export type MerchantCategory =
  | "All"
  | "Healthy Fuel"
  | "Recovery & Physio"
  | "Running Gear"
  | "Wellbeing";

export interface MerchantPromo {
  id: string;
  shopName: string;
  category: Exclude<MerchantCategory, "All">;
  accentColor: string;
  distanceLabel: string;
  zoneId: string;
  zoneName: string;
  headline: string;
  productTitle: string;
  originalPrice: string;
  promoPrice: string;
  discountBadge: string;
  description: string;
  unlockRequirement: string;
  unlocked: boolean;
  claimed: boolean;
  promoCode: string;
  /** Star rating; left out for real shops we have no rating for. */
  rating?: number;
  coordinates: [number, number];
  isNewMerchantPost?: boolean;
  /**
   * Run this many km in one run to unlock the perk (instead of holding a
   * loop). Such perks get a pin on the map: "!" while locked.
   */
  unlockKm?: number;
  /** Where the shop is, for its map pin. */
  position?: LatLng;
}

export interface WellbeingService {
  id: string;
  title: string;
  provider: string;
  category: "Service Navigation" | "Wellbeing Support" | "Care Coordination" | "Safe Route";
  description: string;
  availability: string;
  distance: string;
  actionLabel: string;
  nonDiagnosticNote: string;
}

export interface TurfEvent {
  id: string;
  actorId: OwnerId;
  targetId?: OwnerId;
  zoneName: string;
  action: "captured" | "stole" | "defended" | "challenged";
  timeAgo: string;
  pointsDelta: number;
}

/**
 * A weekly "Deal Battle": runners score laps of a sponsor's loop, and the
 * shop rewards the leaders. Laps (not speed) so beginners can compete, with a
 * daily cap so nobody is pushed into over-training.
 */
export interface DealBattle {
  id: string;
  merchantId: string;
  /** Territory id of the loop that counts. */
  territoryId: string;
  /** Reward for #1, e.g. "Free smoothie". */
  topPrize: string;
  /** Reward for ranks 2–5. */
  podiumReward: string;
  /** Reward for anyone with at least one lap. */
  everyoneReward: string;
  endsLabel: string;
  /** Laps each runner has scored this week. */
  laps: Partial<Record<Exclude<OwnerId, "neutral">, number>>;
  /** Your laps counted today, for the daily cap. */
  yourLapsToday: number;
}
