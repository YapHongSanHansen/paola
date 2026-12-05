import { ChevronRight, Crown, Medal, ShieldCheck, Swords, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhoneSheet } from "@/components/paola/PhoneSheet";
import { RunnerAvatar } from "@/components/paola/RunnerAvatar";
import { BATTLE_DAILY_LAP_CAP } from "@/data/mockData";
import { nextTarget, standings, yourReward, yourStanding } from "@/lib/battles";
import { cn } from "@/lib/utils";
import type { DealBattle, MerchantPromo, OwnerId, RunnerFriend } from "@/types/paola";

type Runners = Record<Exclude<OwnerId, "neutral">, RunnerFriend>;

const laps = (n: number) => `${n} ${n === 1 ? "lap" : "laps"}`;

/** One line that says where you stand and what closes the gap (Zeigarnik: one open loop, one path). */
export function battleStatus(battle: DealBattle, runners: Runners): string {
  const me = yourStanding(battle);
  const target = nextTarget(battle);
  if (!me) return `Run ${laps(1)} to join and get ${battle.everyoneReward}`;
  if (me.rank === 1 && !target) return `You're leading · keep it till ${battle.endsLabel.split(" ")[0]}`;
  if (target) {
    const name = runners[target.runnerId].name.split(" ")[0];
    return `You're #${me.rank} · ${laps(target.lapsToPass)} to pass ${name}`;
  }
  return `You're #${me.rank}`;
}

/**
 * The battle strip on a perk card. It is the only tinted element on the card,
 * so it reads first (Von Restorff); plain perks never get this treatment.
 */
export function BattleStrip({
  battle,
  runners,
  onOpen,
}: {
  battle: DealBattle;
  runners: Runners;
  onOpen: () => void;
}) {
  const me = yourStanding(battle);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="mx-(--card-spacing) flex min-h-14 cursor-pointer items-center gap-3 rounded-xl bg-brand-50 px-3 py-2.5 text-left ring-1 ring-brand-200 transition hover:bg-brand-100"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
        <Swords className="size-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-footnote font-semibold text-brand-700">
          Battle · {battle.topPrize} for #1
        </span>
        <span className="block truncate text-footnote text-foreground">{battleStatus(battle, runners)}</span>
      </span>
      {me && (
        <span className="shrink-0 text-right">
          <span className="block text-title3 font-bold tabular-nums leading-none">#{me.rank}</span>
          <span className="text-caption text-muted-foreground">{laps(me.laps)}</span>
        </span>
      )}
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
    </button>
  );
}

/** The battle up close: what you can win, who's ahead, the rules, and one action. */
export function BattleSheet({
  battle,
  merchant,
  loopName,
  runners,
  onClose,
  onRunLoop,
}: {
  battle: DealBattle;
  merchant: MerchantPromo;
  loopName: string;
  runners: Runners;
  onClose: () => void;
  onRunLoop: () => void;
}) {
  const rows = standings(battle);
  const me = yourStanding(battle);
  const reward = yourReward(battle);
  const capped = battle.yourLapsToday >= BATTLE_DAILY_LAP_CAP;

  const tiers = [
    { id: "top", label: "#1", reward: battle.topPrize, icon: <Crown className="size-4 text-amber-500" />, active: me?.rank === 1 },
    { id: "podium", label: "Top 5", reward: battle.podiumReward, icon: <Medal className="size-4 text-slate-400" />, active: !!me && me.rank > 1 && me.rank <= 5 },
    { id: "all", label: "1+ lap", reward: battle.everyoneReward, icon: <Ticket className="size-4 text-muted-foreground" />, active: !!me && me.rank > 5 },
  ];

  return (
    <PhoneSheet
      title={merchant.shopName}
      eyebrow={<span className="inline-flex items-center gap-1"><Swords className="size-3.5" /> Deal Battle · ends {battle.endsLabel}</span>}
      onClose={onClose}
      footer={
        <div className="space-y-2">
          <Button size="lg" className="h-12 w-full rounded-full text-callout" onClick={onRunLoop}>
            Run {loopName}
          </Button>
          {capped && (
            <p className="text-center text-footnote text-muted-foreground">
              You&apos;ve hit today&apos;s {BATTLE_DAILY_LAP_CAP}-lap limit. More laps count tomorrow.
            </p>
          )}
        </div>
      }
    >
      <div className="space-y-5 pb-2">
        <p className="text-callout text-muted-foreground">
          Run laps of <b className="text-foreground">{loopName}</b> this week. The most laps wins. Speed doesn&apos;t matter.
        </p>

        <section aria-label="Prizes" className="grid grid-cols-3 gap-2">
          {tiers.map((t) => (
            <div
              key={t.id}
              className={cn(
                "rounded-2xl border p-3",
                t.active ? "border-brand-600 bg-brand-50" : "border-border"
              )}
            >
              <div className="flex items-center gap-1 text-footnote font-semibold">
                {t.icon} {t.label}
              </div>
              <div className="mt-1 text-footnote leading-snug">{t.reward}</div>
              {t.active && <div className="mt-1.5 text-caption font-semibold text-brand-700">You&apos;re here</div>}
            </div>
          ))}
        </section>

        <section className="space-y-1">
          <div className="flex items-baseline justify-between pb-1">
            <h3 className="text-footnote font-semibold text-muted-foreground">This week</h3>
            <span className="text-footnote text-muted-foreground">{battleStatus(battle, runners)}</span>
          </div>
          {rows.map((r) => {
            const isYou = r.runnerId === "you";
            return (
              <div
                key={r.runnerId}
                className={cn("-mx-2 flex min-h-12 items-center gap-3 rounded-xl px-2", isYou && "bg-brand-50")}
              >
                <span className="w-6 text-center text-callout font-bold tabular-nums text-muted-foreground">{r.rank}</span>
                <RunnerAvatar runner={runners[r.runnerId]} />
                <span className={cn("min-w-0 flex-1 truncate text-callout", isYou && "font-semibold")}>
                  {runners[r.runnerId].name}
                </span>
                <span className="text-callout font-semibold tabular-nums">{laps(r.laps)}</span>
              </div>
            );
          })}
          {!me && (
            <div className="-mx-2 flex min-h-12 items-center gap-3 rounded-xl border border-dashed border-brand-200 px-2">
              <span className="w-6 text-center text-callout text-muted-foreground">–</span>
              <RunnerAvatar runner={runners.you} showLive={false} />
              <span className="flex-1 text-callout text-muted-foreground">You · not in yet</span>
            </div>
          )}
        </section>

        {reward && (
          <p className="rounded-2xl bg-success-soft p-3.5 text-callout text-success">
            If it ended now, you&apos;d win <b>{reward}</b>.
          </p>
        )}

        <div className="flex items-start gap-2.5 text-footnote text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-care" />
          <span>
            Up to {BATTLE_DAILY_LAP_CAP} laps a day count, so rest days never cost you the win. Run in daylight or on
            lit roads, and skip a day if your body says so.
          </span>
        </div>
      </div>
    </PhoneSheet>
  );
}
