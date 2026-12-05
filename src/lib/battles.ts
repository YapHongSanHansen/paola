import type { DealBattle, OwnerId } from "@/types/paola";

type RunnerId = Exclude<OwnerId, "neutral">;

export interface BattleStanding {
  runnerId: RunnerId;
  laps: number;
  rank: number;
}

/** Runners with at least one lap, most laps first. Ties share a rank. */
export function standings(battle: DealBattle): BattleStanding[] {
  const rows = (Object.entries(battle.laps) as [RunnerId, number][])
    .filter(([, laps]) => laps > 0)
    .sort((a, b) => b[1] - a[1]);
  return rows.map(([runnerId, laps]) => ({
    runnerId,
    laps,
    rank: 1 + rows.filter(([, l]) => l > laps).length,
  }));
}

export function yourStanding(battle: DealBattle): BattleStanding | null {
  return standings(battle).find((s) => s.runnerId === "you") ?? null;
}

/** The reward your current rank earns, or null before your first lap. */
export function yourReward(battle: DealBattle): string | null {
  const me = yourStanding(battle);
  if (!me) return null;
  if (me.rank === 1) return battle.topPrize;
  if (me.rank <= 5) return battle.podiumReward;
  return battle.everyoneReward;
}

/** The runner just ahead of you, and how many laps it takes to pass them. */
export function nextTarget(battle: DealBattle): { runnerId: RunnerId; lapsToPass: number } | null {
  const rows = standings(battle);
  const myLaps = battle.laps.you ?? 0;
  const ahead = rows.filter((r) => r.runnerId !== "you" && r.laps >= myLaps);
  if (ahead.length === 0) return null;
  const closest = ahead[ahead.length - 1];
  return { runnerId: closest.runnerId, lapsToPass: closest.laps - myLaps + 1 };
}
