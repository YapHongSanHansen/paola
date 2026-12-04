export type OwnerId = "you" | "marcus" | "aisha" | "meilin" | "dev" | "neutral";

export type TabKey = "feed" | "map" | "run" | "battle" | "merchants";

export type MapLayer = "all" | "turf" | "merchants" | "wellbeing";

export interface RunnerFriend {
  id: Exclude<OwnerId, "neutral">;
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
  runnerId: Exclude<OwnerId, "neutral">;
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
  rating: number;
  coordinates: [number, number];
  isNewMerchantPost?: boolean;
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
  actorId: Exclude<OwnerId, "neutral">;
  targetId?: Exclude<OwnerId, "neutral">;
  zoneName: string;
  action: "captured" | "stole" | "defended" | "challenged";
  timeAgo: string;
  pointsDelta: number;
}
