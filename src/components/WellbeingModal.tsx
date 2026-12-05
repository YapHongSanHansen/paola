"use client";

import { useState, type ReactNode } from "react";
import { BatteryLow, Check, CloudRain, Compass, Footprints, HeartHandshake, Map, Phone, Smile, Sun, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhoneSheet } from "@/components/paola/PhoneSheet";
import { cn } from "@/lib/utils";
import type { WellbeingService } from "@/types/paola";

interface CareHubProps {
  services: WellbeingService[];
  onClose: () => void;
  onJumpToWellbeingMap: () => void;
}

const MOODS: { id: string; label: string; icon: ReactNode; tip: string }[] = [
  { id: "energized", label: "Full of energy", icon: <Sun />, tip: "Lovely. A tempo loop could take some territory today." },
  { id: "steady", label: "Steady", icon: <Smile />, tip: "An easy, chatty-pace loop sounds right. No need to push." },
  { id: "sore", label: "Legs are sore", icon: <BatteryLow />, tip: "Rest counts as training. A gentle walk or a stretch session might feel good." },
  { id: "low", label: "Feeling low", icon: <CloudRain />, tip: "Thanks for telling us. Tonight's run crew is friendly and no-drop, or just talk to someone below." },
];

const SERVICE_ICON: Record<WellbeingService["category"], ReactNode> = {
  "Wellbeing Support": <Users />,
  "Care Coordination": <Footprints />,
  "Safe Route": <Map />,
  "Service Navigation": <HeartHandshake />,
};

/** Care Hub: a non-diagnostic check-in plus ways to get support near APU. */
export default function WellbeingModal({ services, onClose, onJumpToWellbeingMap }: CareHubProps) {
  const [mood, setMood] = useState<string | null>(null);
  const [connected, setConnected] = useState<string[]>([]);
  const chosen = MOODS.find((m) => m.id === mood);

  function act(svc: WellbeingService) {
    if (svc.category === "Safe Route") {
      onJumpToWellbeingMap();
      onClose();
      return;
    }
    setConnected((prev) => (prev.includes(svc.id) ? prev : [...prev, svc.id]));
  }

  return (
    <PhoneSheet title="How are you today?" eyebrow="Care Hub" onClose={onClose}>
      <div className="space-y-5 pb-2">
        <div role="radiogroup" aria-label="How you're feeling" className="grid grid-cols-2 gap-2">
          {MOODS.map((m) => {
            const active = mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMood(m.id)}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center gap-2.5 rounded-2xl border px-3 text-left text-callout font-medium transition [&_svg]:size-5",
                  active ? "border-care bg-care-soft text-care" : "border-border hover:bg-muted"
                )}
              >
                {m.icon}
                {m.label}
              </button>
            );
          })}
        </div>

        {chosen && (
          <p key={chosen.id} className="animate-rise rounded-2xl bg-care-soft p-3.5 text-callout text-care">
            {chosen.tip}
          </p>
        )}

        <section className="space-y-2">
          <h3 className="text-footnote font-semibold text-muted-foreground">Support near APU</h3>
          {services.map((svc) => {
            const done = connected.includes(svc.id);
            return (
              <div key={svc.id} className="flex gap-3 rounded-2xl border border-border p-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-care-soft text-care [&_svg]:size-5">
                  {SERVICE_ICON[svc.category]}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-callout font-semibold">{svc.title}</div>
                  <p className="text-footnote text-muted-foreground">{svc.description}</p>
                  <div className="text-caption text-muted-foreground">
                    {svc.availability} · {svc.nonDiagnosticNote}
                  </div>
                  <Button
                    variant={done ? "outline" : "secondary"}
                    className={cn("mt-1.5 h-10 rounded-full px-4", !done && "bg-care-soft text-care hover:bg-care-soft/70")}
                    onClick={() => act(svc)}
                  >
                    {done ? <><Check /> You&apos;re connected</> : <><Compass /> {svc.actionLabel}</>}
                  </Button>
                </div>
              </div>
            );
          })}
        </section>

        <section className="rounded-2xl bg-surface p-3.5">
          <div className="flex items-center gap-2 text-callout font-semibold">
            <Phone className="size-4" /> Need to talk to someone now?
          </div>
          <p className="mt-1 text-footnote text-muted-foreground">
            Befrienders KL, 24 hours: <b className="text-foreground">03-7627 2929</b>. Talian HEAL: <b className="text-foreground">15555</b>.
            In an emergency, call <b className="text-foreground">999</b>. You can also visit APU&apos;s student counselling team.
          </p>
        </section>

        <p className="text-caption text-muted-foreground">
          PaoLa helps you find support. It doesn&apos;t diagnose or replace professional care.
        </p>
      </div>
    </PhoneSheet>
  );
}
