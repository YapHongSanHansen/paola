"use client";

import { useState, type FormEvent } from "react";
import { Check, Footprints, Lock, MapPin, QrCode, ShoppingBag, Sparkles, Star, Store, Swords } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BattleSheet, BattleStrip } from "@/components/paola/DealBattle";
import { PhoneSheet } from "@/components/paola/PhoneSheet";
import type { LatLng } from "@/data/apuPlayArea";
import type { Territory } from "@/data/territories";
import { cn } from "@/lib/utils";
import type { DealBattle, MerchantCategory, MerchantPromo, OwnerId, RunnerFriend } from "@/types/paola";

type Category = Exclude<MerchantCategory, "All">;

interface PerksTabProps {
  merchants: MerchantPromo[];
  battles: DealBattle[];
  territories: Territory[];
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  onClaimPromo: (merchantId: string) => void;
  onAddMerchantPromo: (promo: MerchantPromo, battle?: DealBattle) => void;
  onJumpToTerritory: (territoryId: string) => void;
  /** Your longest single run so far (including the one in progress), for run-to-unlock perks. */
  bestRunKm: number;
  /** Pans the map to a shop. */
  onShowPlace: (position: LatLng) => void;
}

type Filter = MerchantCategory | "Battles";

const CATEGORIES: MerchantCategory[] = ["All", "Healthy Fuel", "Recovery & Physio", "Running Gear", "Wellbeing"];
const FILTERS: Filter[] = ["All", "Battles", ...CATEGORIES.slice(1)];

const fieldClass =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-body outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25";

export default function PerksTab({
  merchants,
  battles,
  territories,
  runners,
  onClaimPromo,
  onAddMerchantPromo,
  onJumpToTerritory,
  bestRunKm,
  onShowPlace,
}: PerksTabProps) {
  const [category, setCategory] = useState<Filter>("All");
  const [battleId, setBattleId] = useState<string | null>(null);
  const [voucher, setVoucher] = useState<MerchantPromo | null>(null);
  const [showStudio, setShowStudio] = useState(false);

  // A perk unlocks once you've run its distance in one go, or (sponsored
  // loops) while you hold its territory, so it updates live as you run.
  const holder = (m: MerchantPromo) => territories.find((t) => t.id === m.zoneId)?.ownerId;
  const isUnlocked = (m: MerchantPromo) =>
    m.unlockKm !== undefined ? bestRunKm >= m.unlockKm : holder(m) === "you";

  const battleFor = (m: MerchantPromo) => battles.find((b) => b.merchantId === m.id);
  const shown =
    category === "All"
      ? merchants
      : category === "Battles"
      ? merchants.filter((m) => battleFor(m))
      : merchants.filter((m) => m.category === category);
  const sorted = [...shown].sort((a, b) => Number(isUnlocked(b)) - Number(isUnlocked(a)));
  const unlockedCount = merchants.filter(isUnlocked).length;
  const joined = battles.filter((b) => (b.laps.you ?? 0) > 0).length;
  const openBattle = battles.find((b) => b.id === battleId);
  const openBattleMerchant = openBattle && merchants.find((m) => m.id === openBattle.merchantId);

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="space-y-4 px-4 pb-6">
        <p className="text-callout text-muted-foreground">
          Shops in and around APU reward your running. Some unlock after a run, others while you hold their loop.
        </p>

        <div className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Sparkles className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-body font-semibold">
              {unlockedCount} of {merchants.length} perks unlocked
            </div>
            <div className="text-footnote text-muted-foreground">
              {joined > 0 ? `You're in ${joined} of ${battles.length} deal battles` : "Run and capture loops to unlock the rest"}
            </div>
          </div>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Filter perks">
          {FILTERS.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setCategory(cat)}
                className={cn(
                  "h-9 shrink-0 cursor-pointer rounded-full border px-3.5 text-footnote font-medium transition",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-foreground hover:bg-muted"
                )}
              >
                {cat === "Battles" && <Swords className="mr-1 inline size-3.5 align-[-2px]" />}
                {cat}
              </button>
            );
          })}
        </div>

        {sorted.length === 0 && (
          <p className="py-8 text-center text-callout text-muted-foreground">
            No {category.toLowerCase()} perks near APU yet. Check back soon.
          </p>
        )}

        {sorted.map((m) => {
          const unlocked = isUnlocked(m);
          const owner = holder(m);
          const ownerName = owner && owner !== "you" ? runners[owner].name.split(" ")[0] : null;
          return (
            <Card key={m.id} className="gap-3 shadow-xs">
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${m.accentColor}1f`, color: m.accentColor }}
                  >
                    <ShoppingBag className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-body font-semibold">{m.shopName}</h3>
                    <div className="flex items-center gap-1 text-footnote text-muted-foreground">
                      {m.rating !== undefined && (
                        <>
                          <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
                          <span className="sr-only">Rated</span>
                          {m.rating.toFixed(1)} ·{" "}
                        </>
                      )}
                      {m.distanceLabel}
                    </div>
                  </div>
                  <Badge className="h-6 bg-brand-50 px-2 text-caption font-semibold text-brand-700">{m.discountBadge}</Badge>
                </div>

                <div>
                  <div className="text-callout font-medium">{m.productTitle}</div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-title3 font-bold tabular-nums text-success">{m.promoPrice}</span>
                    {m.originalPrice && (
                      <span className="text-footnote tabular-nums text-muted-foreground line-through">{m.originalPrice}</span>
                    )}
                  </div>
                  <p className="mt-1 text-footnote text-muted-foreground">{m.description}</p>
                </div>
              </CardContent>

              {battleFor(m) && (
                <BattleStrip battle={battleFor(m)!} runners={runners} onOpen={() => setBattleId(battleFor(m)!.id)} />
              )}

              {m.unlockKm !== undefined ? (
                <CardFooter className="justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-footnote">
                      {unlocked ? (
                        <Check className="size-4 shrink-0 text-success" />
                      ) : (
                        <Footprints className="size-4 shrink-0 text-primary" />
                      )}
                      <span className="truncate font-medium">
                        {unlocked ? "Unlocked · you ran " + m.unlockKm + " km" : m.unlockRequirement}
                      </span>
                    </div>
                    {!unlocked && (
                      <>
                        <Progress
                          value={Math.round((Math.min(bestRunKm, m.unlockKm) / m.unlockKm) * 100)}
                          aria-label={`${bestRunKm.toFixed(1)} of ${m.unlockKm} km`}
                          className="[&_[data-slot=progress-indicator]]:bg-brand [&_[data-slot=progress-track]]:h-1.5"
                        />
                        <div className="text-caption tabular-nums text-muted-foreground">
                          {Math.min(bestRunKm, m.unlockKm).toFixed(1)} of {m.unlockKm} km
                        </div>
                      </>
                    )}
                  </div>
                  {unlocked ? (
                    <Button
                      size="lg"
                      variant={m.claimed ? "outline" : "default"}
                      className="h-10 shrink-0 rounded-full px-4"
                      onClick={() => {
                        if (!m.claimed) onClaimPromo(m.id);
                        setVoucher(m);
                      }}
                    >
                      <QrCode /> {m.claimed ? "Show pass" : `Claim ${m.discountBadge.toLowerCase()}`}
                    </Button>
                  ) : (
                    m.position && (
                      <Button
                        size="lg"
                        variant="outline"
                        className="h-10 shrink-0 rounded-full px-4"
                        onClick={() => onShowPlace(m.position!)}
                      >
                        <MapPin /> Show on map
                      </Button>
                    )
                  )}
                </CardFooter>
              ) : (
              <CardFooter className="justify-between gap-2 py-3">
                <button
                  type="button"
                  onClick={() => onJumpToTerritory(m.zoneId)}
                  className="flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 text-left text-footnote"
                >
                  {unlocked ? (
                    <Check className="size-4 shrink-0 text-success" />
                  ) : (
                    <Lock className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {unlocked ? `You hold ${m.zoneName}` : m.zoneName}
                    </span>
                    {!unlocked && (
                      <span className="block truncate text-muted-foreground">
                        {ownerName ? `Held by ${ownerName} · take it to unlock` : "Unclaimed · run it to unlock"}
                      </span>
                    )}
                  </span>
                </button>
                {unlocked ? (
                  <Button
                    size="lg"
                    variant={m.claimed ? "outline" : "default"}
                    className="h-10 shrink-0 rounded-full px-4"
                    onClick={() => {
                      if (!m.claimed) onClaimPromo(m.id);
                      setVoucher(m);
                    }}
                  >
                    <QrCode /> {m.claimed ? "Show pass" : "Claim deal"}
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-10 shrink-0 rounded-full px-4"
                    onClick={() => onJumpToTerritory(m.zoneId)}
                  >
                    <MapPin /> Show on map
                  </Button>
                )}
              </CardFooter>
              )}
            </Card>
          );
        })}

        <button
          type="button"
          onClick={() => setShowStudio(true)}
          className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-3 text-footnote font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <Store className="size-4" /> Own a shop near APU? Sponsor a loop
        </button>
      </div>

      {voucher && (
        <PhoneSheet title={voucher.shopName} eyebrow="Runner pass" onClose={() => setVoucher(null)}>
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface py-6">
            <QrCode className="size-36" strokeWidth={1.25} aria-label="QR code" />
            <div className="font-mono text-title3 font-bold tracking-[0.2em]">{voucher.promoCode}</div>
            <div className="text-callout">
              {voucher.productTitle} · <b className="text-success">{voucher.promoPrice}</b>
            </div>
          </div>
          <p className="mt-4 text-center text-footnote text-muted-foreground">
            {voucher.unlockKm !== undefined
              ? `Show this at the counter at ${voucher.shopName}.`
              : `Show this at the counter. It works while you hold ${voucher.zoneName}.`}
          </p>
        </PhoneSheet>
      )}

      {openBattle && openBattleMerchant && (
        <BattleSheet
          battle={openBattle}
          merchant={openBattleMerchant}
          loopName={territories.find((t) => t.id === openBattle.territoryId)?.name ?? openBattleMerchant.zoneName}
          runners={runners}
          onClose={() => setBattleId(null)}
          onRunLoop={() => {
            setBattleId(null);
            onJumpToTerritory(openBattle.territoryId);
          }}
        />
      )}

      {showStudio && (
        <MerchantStudio
          territories={territories}
          onClose={() => setShowStudio(false)}
          onPublish={(promo, battle) => {
            onAddMerchantPromo(promo, battle);
            setShowStudio(false);
          }}
        />
      )}
    </ScrollArea>
  );
}

function MerchantStudio({
  territories,
  onClose,
  onPublish,
}: {
  territories: Territory[];
  onClose: () => void;
  onPublish: (promo: MerchantPromo, battle?: DealBattle) => void;
}) {
  const [withBattle, setWithBattle] = useState(true);
  const [topPrize, setTopPrize] = useState("");
  const [shopName, setShopName] = useState("");
  const [productTitle, setProductTitle] = useState("");
  const [category, setCategory] = useState<Category>("Healthy Fuel");
  const [originalPrice, setOriginalPrice] = useState("RM 24.00");
  const [promoPrice, setPromoPrice] = useState("RM 15.00");
  const [territoryId, setTerritoryId] = useState(territories[0]?.id ?? "");

  function submit(e: FormEvent) {
    e.preventDefault();
    const t = territories.find((x) => x.id === territoryId) ?? territories[0];
    if (!shopName.trim() || !productTitle.trim() || !t) return;
    const id = `m-${Date.now()}`;
    const battle: DealBattle | undefined = withBattle
      ? {
          id: `b-${Date.now()}`,
          merchantId: id,
          territoryId: t.id,
          topPrize: topPrize.trim() || `Free ${productTitle.trim().toLowerCase()}`,
          podiumReward: "50% off",
          everyoneReward: "20% off",
          endsLabel: "Sun 11:59 PM",
          laps: {},
          yourLapsToday: 0,
        }
      : undefined;
    onPublish({
      id,
      shopName: shopName.trim(),
      category,
      accentColor: "#D63F00",
      distanceLabel: `150m · ${t.name.replace(/ (Loop|Circuit|Block)$/, "")}`,
      zoneId: t.id,
      zoneName: t.name,
      headline: "New sponsor",
      productTitle: productTitle.trim(),
      originalPrice,
      promoPrice,
      discountBadge: "New",
      description: "A new runner deal from a shop near APU.",
      unlockRequirement: `Hold ${t.name}`,
      unlocked: false,
      claimed: false,
      promoCode: `PAO-${Math.floor(1000 + Math.random() * 9000)}`,
      rating: 5,
      coordinates: [0, 0],
      isNewMerchantPost: true,
    }, battle);
  }

  return (
    <PhoneSheet
      title="Sponsor a loop"
      eyebrow="Merchant Studio · preview"
      onClose={onClose}
      footer={
        <Button type="submit" form="merchant-studio" size="lg" className="h-12 w-full rounded-full text-callout">
          Publish deal
        </Button>
      }
    >
      <form id="merchant-studio" onSubmit={submit} className="space-y-4 pb-2">
        <label className="block space-y-1.5">
          <span className="text-footnote font-medium">Shop name</span>
          <input required value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="Kopi & Pace" className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-footnote font-medium">Deal</span>
          <input
            required
            value={productTitle}
            onChange={(e) => setProductTitle(e.target.value)}
            placeholder="Cold brew + banana oat bar"
            className={fieldClass}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-footnote font-medium">Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className={fieldClass}>
              {CATEGORIES.slice(1).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-footnote font-medium">Sponsored loop</span>
            <select value={territoryId} onChange={(e) => setTerritoryId(e.target.value)} className={fieldClass}>
              {territories.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-footnote font-medium">Usual price</span>
            <input value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} className={fieldClass} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-footnote font-medium">Runner price</span>
            <input value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} className={cn(fieldClass, "font-semibold text-success")} />
          </label>
        </div>
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-border px-3.5">
          <Swords className="size-5 shrink-0 text-primary" />
          <span className="flex-1">
            <span className="block text-callout font-medium">Run a weekly battle</span>
            <span className="block text-footnote text-muted-foreground">Most laps of your loop wins a prize</span>
          </span>
          <input
            type="checkbox"
            checked={withBattle}
            onChange={(e) => setWithBattle(e.target.checked)}
            className="size-5 accent-[var(--primary)]"
          />
        </label>
        {withBattle && (
          <label className="block space-y-1.5">
            <span className="text-footnote font-medium">Prize for #1</span>
            <input value={topPrize} onChange={(e) => setTopPrize(e.target.value)} placeholder="Free cold brew for a week" className={fieldClass} />
          </label>
        )}
        <p className="text-footnote text-muted-foreground">
          Runners unlock your deal while they hold your loop. Battle prizes go to the top runners on Sunday night.
        </p>
      </form>
    </PhoneSheet>
  );
}
