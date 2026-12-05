"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Lock,
  MapPin,
  Plus,
  QrCode,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  X,
} from "lucide-react";
import {
  MerchantCategory,
  MerchantPromo,
  TerritoryZone,
} from "@/types/paola";

interface MerchantsTabProps {
  merchants: MerchantPromo[];
  zones: TerritoryZone[];
  onClaimPromo: (merchantId: string) => void;
  onAddMerchantPromo: (promo: MerchantPromo) => void;
  onJumpToZone: (zoneId: string) => void;
}

const CATEGORIES: MerchantCategory[] = [
  "All",
  "Healthy Fuel",
  "Recovery & Physio",
  "Running Gear",
  "Wellbeing",
];

export default function MerchantsTab({
  merchants,
  zones,
  onClaimPromo,
  onAddMerchantPromo,
  onJumpToZone,
}: MerchantsTabProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<MerchantCategory>("All");
  const [activeVoucher, setActiveVoucher] = useState<MerchantPromo | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);

  // Merchant Promo Builder state
  const [shopName, setShopName] = useState("");
  const [productTitle, setProductTitle] = useState("");
  const [category, setCategory] =
    useState<Exclude<MerchantCategory, "All">>("Healthy Fuel");
  const [originalPrice, setOriginalPrice] = useState("RM 24.00");
  const [promoPrice, setPromoPrice] = useState("RM 15.00");
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "z1");

  const filtered =
    selectedCategory === "All"
      ? merchants
      : merchants.filter((m) => m.category === selectedCategory);

  function handlePublishPromo(e: React.FormEvent) {
    e.preventDefault();
    if (!shopName.trim() || !productTitle.trim()) return;
    const chosenZone = zones.find((z) => z.id === zoneId) ?? zones[0];
    const newPromo: MerchantPromo = {
      id: `m-${Date.now()}`,
      shopName: shopName.trim(),
      category,
      accentColor: "#FC4C02",
      distanceLabel: `150m · ${chosenZone.district}`,
      zoneId: chosenZone.id,
      zoneName: chosenZone.name,
      headline: "Live Merchant Promotion",
      productTitle: productTitle.trim(),
      originalPrice,
      promoPrice,
      discountBadge: "RUNNER DEAL",
      description:
        "Freshly promoted local partner offer visible on the turf map and runner feed.",
      unlockRequirement: `Hold or run through ${chosenZone.name}`,
      unlocked: chosenZone.ownerId === "you",
      claimed: false,
      promoCode: `PAO-${Math.floor(1000 + Math.random() * 9000)}`,
      rating: 5.0,
      coordinates: [chosenZone.center[0] + 18, chosenZone.center[1] - 16],
      isNewMerchantPost: true,
    };
    onAddMerchantPromo(newPromo);
    setShopName("");
    setProductTitle("");
    setShowBuilder(false);
  }

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24 space-y-4">
      {/* Merchant Portal Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-orange-50 via-white to-slate-50 border border-amber-500/30 p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-600">
              <Store className="w-3.5 h-3.5" /> Local Shops & Partner Perks
            </span>
            <h2 className="text-base font-extrabold text-slate-900 mt-0.5">
              Capture Zones, Unlock Shop Deals
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Local cafés, physios & gear shops sponsor territories along your
              run routes.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="text-[11px] text-slate-600">
            <strong className="text-slate-900">
              {merchants.filter((m) => m.unlocked).length}/{merchants.length}
            </strong>{" "}
            deals unlocked by your zones
          </div>
          <button
            type="button"
            onClick={() => setShowBuilder(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Promote Shop
          </button>
        </div>
      </section>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                active
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Merchant Product Promo Cards */}
      <div className="space-y-3">
        {filtered.map((promo) => (
          <article
            key={promo.id}
            className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3 relative overflow-hidden"
          >
            {promo.isNewMerchantPost && (
              <span className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FC4C02]/20 text-[#FC4C02] border border-[#FC4C02]/40">
                <Sparkles className="w-2.5 h-2.5" /> Newly Promoted
              </span>
            )}

            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border border-slate-200"
                  style={{ backgroundColor: `${promo.accentColor}22` }}
                >
                  <ShoppingBag
                    className="w-5 h-5"
                    style={{ color: promo.accentColor }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {promo.shopName}
                    </h3>
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-700 font-semibold shrink-0">
                      <Star className="w-3 h-3 fill-amber-500" /> {promo.rating}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {promo.category} · {promo.distanceLabel}
                  </div>
                </div>
              </div>

              <span
                className="shrink-0 text-[10px] font-extrabold px-2 py-1 rounded-xl text-white"
                style={{ backgroundColor: promo.accentColor }}
              >
                {promo.discountBadge}
              </span>
            </div>

            {/* Product Highlight Box */}
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">
                  {promo.productTitle}
                </div>
                <div className="shrink-0 flex items-baseline gap-1.5">
                  <span className="text-[11px] line-through text-slate-400">
                    {promo.originalPrice}
                  </span>
                  <span className="text-sm font-mono font-extrabold text-emerald-600">
                    {promo.promoPrice}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {promo.description}
              </p>
            </div>

            {/* Unlock Condition + CTA */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onJumpToZone(promo.zoneId)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-slate-900 cursor-pointer truncate"
              >
                <MapPin className="w-3.5 h-3.5 text-[#FC4C02] shrink-0" />
                <span className="truncate">{promo.unlockRequirement}</span>
              </button>

              {promo.unlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!promo.claimed) onClaimPromo(promo.id);
                    setActiveVoucher(promo);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                    promo.claimed
                      ? "bg-emerald-500/20 text-emerald-700 border border-emerald-500/30"
                      : "bg-[#FC4C02] hover:bg-[#ff5b17] text-white"
                  }`}
                >
                  {promo.claimed ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Show Pass
                    </>
                  ) : (
                    <>
                      <QrCode className="w-3.5 h-3.5" /> Claim Deal
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onJumpToZone(promo.zoneId)}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3 h-3 text-amber-600" /> Run Zone
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* QR Voucher Modal */}
      {activeVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[390px] rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Merchant Runner Pass
                </span>
                <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                  {activeVoucher.shopName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVoucher(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-white p-4 text-slate-900 flex flex-col items-center gap-2">
              <QrCode className="w-24 h-24 text-slate-900" />
              <div className="font-mono text-sm font-extrabold tracking-widest">
                {activeVoucher.promoCode}
              </div>
              <div className="text-[11px] text-slate-400 text-center">
                {activeVoucher.productTitle} ·{" "}
                <strong>{activeVoucher.promoPrice}</strong>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              Show this pass in-store at{" "}
              <strong className="text-slate-700">
                {activeVoucher.zoneName}
              </strong>{" "}
              within 24h of holding the territory.
            </p>
          </div>
        </div>
      )}

      {/* Merchant Self-Serve Promo Builder Modal */}
      {showBuilder && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handlePublishPromo}
            className="w-full max-w-[390px] rounded-3xl bg-white border border-slate-200 p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                  Merchant Studio Preview
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  Promote Your Shop & Product
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Shop / Clinic Name
                </label>
                <input
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Kopi & Pace Wellness Bar"
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#FC4C02]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Product / Service Title
                </label>
                <input
                  required
                  value={productTitle}
                  onChange={(e) => setProductTitle(e.target.value)}
                  placeholder="e.g. Cold Brew + Banana Oat Recovery Bar"
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#FC4C02]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(
                        e.target.value as Exclude<MerchantCategory, "All">
                      )
                    }
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-2 text-slate-900 focus:outline-none"
                  >
                    <option value="Healthy Fuel">Healthy Fuel</option>
                    <option value="Recovery & Physio">Recovery & Physio</option>
                    <option value="Running Gear">Running Gear</option>
                    <option value="Wellbeing">Wellbeing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Sponsor Turf Zone
                  </label>
                  <select
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-2 text-slate-900 focus:outline-none"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Original Price
                  </label>
                  <input
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Runner Promo Price
                  </label>
                  <input
                    value={promoPrice}
                    onChange={(e) => setPromoPrice(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-emerald-600 font-bold"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-2xl bg-[#FC4C02] hover:bg-[#ff5b17] text-white font-bold text-xs cursor-pointer transition"
            >
              Publish Promotion to Map & Feed
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
