---
name: paola-design
description: PaoLa's design system and UI rules. Use before adding or changing any screen, component, sheet, animation or copy in the PaoLa app (src/components, src/app/globals.css). Covers tokens (colour, type, spacing, motion), which shadcn and PaoLa components to reuse, layout and navigation patterns, peak moments, accessibility, and a review checklist. Not for the ChadBuddy dashboard (src/components/dashboard), which has its own dark theme.
---

# PaoLa design system

PaoLa is a territory-running app for students around APU, shown inside an
iPhone 16 Pro Max frame (440 × 956). It should feel like Strava: calm, bold
numbers, one clear action per screen, and a little celebration when you win
ground. These rules come from the Designer Skills suite (Owl-Listener/designer-skills):
color-system, typography-scale, spacing-system, visual-hierarchy,
navigation-patterns, platform-conventions, peak-end-rule, feedback-patterns,
von-restorff-effect, zeigarnik-effect, animation-principles and motion-system.

Before you build, read the files you will touch, and reuse what exists.

## 1. Tokens (all in `src/app/globals.css`)

Never hard-code hex colours or pixel font sizes in components. Use these.

### Colour

| Token (Tailwind class) | Value | Use |
|---|---|---|
| `primary` (`bg-primary`, `text-primary`) | `#d63f00` | Buttons, links, active tab, any orange **text**. 4.6:1 on white. |
| `brand` (`bg-brand`, `text-brand`) | `#fc4c02` | **Graphics only**: routes, bars, progress fill, Record button, the "La" in the logo. 3.4:1, so never for small text. |
| `brand-50` / `brand-100` / `brand-200` | tints | Soft highlight surfaces (battle strip, celebration card). |
| `brand-600` / `brand-700` | `#d63f00` / `#b33500` | Solid celebration fills / orange text on tinted surfaces. |
| `foreground`, `muted-foreground` | `#0a0a0a`, `#6b6b6b` | Body text / secondary text (4.6:1, never lighter). |
| `background`, `surface`, `muted`, `border` | white, `#f6f5f3`, `#f5f5f5`, `#e5e5e5` | Cards / quiet panels / segmented-control track / dividers. |
| `success` (+`-soft`) | `#15803d` | Prices, "You hold…", positive results. |
| `warning` (+`-soft`) | `#b45309` | Cautions. |
| `danger` (+`-soft`) / `destructive` | `#b91c1c` | Errors, Discard. Kept apart from brand orange on purpose. |
| `care` (+`-soft`) | `#0f766e` | Everything wellbeing (Care Hub, mood check-in). |

Runner colours (`runner.color`) are for avatars, routes and territory only.
Status is never colour alone: pair it with an icon or a word.

### Type (iOS text styles; **12px is the floor**)

| Class | Size | Use |
|---|---|---|
| `text-caption` | 12 | Stat labels, timestamps, tab labels |
| `text-footnote` | 13 | Secondary lines, metadata, chips |
| `text-callout` | 15 | Default body in cards, buttons |
| `text-body` | 16 | Inputs, primary list titles |
| `text-title3` | 20 | Medium stat values, card hero numbers |
| `text-title2` | 22 | Sheet titles, run titles |
| `text-title1` | 28 | Screen titles in the bottom sheet |
| `text-large` | 34 | Hero numbers (weekly km, rank) |
| `text-metric` | 56 | The live run clock only |

Numbers always get `tabular-nums`. Weights: 400 / 500 / 600 / 700, with
800 (`font-extrabold`) for the PaoLa wordmark only. Never use `text-[10px]`,
`text-[11px]`, uppercase letter-spaced labels or monospace for UI text.

### Spacing and shape

4px base. Screen inset `px-4`; between sections `space-y-4`; inside cards
`gap-3`. Radii: cards `rounded-2xl` (shadcn Card default `rounded-xl` is fine),
sheets `rounded-t-[28px]`, primary CTAs and chips `rounded-full`.
Touch targets are at least 44 × 44 (`size-11`, `h-11`, `min-h-11`).

### Motion

| Token | Use |
|---|---|
| `animate-sheet-in` | Sheets and full-screen panels entering (320ms, ease-out) |
| `animate-fade-in` | Backdrops |
| `animate-toast-in` | Toasts and small status pills |
| `animate-pop` | Celebrations: capture card, kudos icon (springy) |
| `animate-rise` | Content that appears after an action (tips, celebration text) |
| `--ease-out-soft`, `--ease-spring` | Custom transitions |

Rules: ease-out for things entering, ease-in for things leaving, spring only
for tactile or celebratory moments. Stagger 14–50ms; keep a sequence under
700ms. Animate `transform`, `opacity` or `clip-path`, not layout. Reduced
motion is handled globally in `globals.css`; anything driven by JavaScript must
also check `prefers-reduced-motion` (see `RunRecap.tsx`).

## 2. Components: reuse before you build

**shadcn (`src/components/ui`, Base UI under the hood):** `Button`, `Card`
(+`CardHeader/Title/Content/Footer`), `Badge`, `Avatar`, `Progress`,
`ScrollArea`, `Separator`, `Tabs`, `ToggleGroup`. Add more with
`npx shadcn@latest add <name>`. The `dark:` variant only applies under a
`.dark` class; PaoLa is light-only.

**PaoLa (`src/components/paola`):**

| Component | Use it for |
|---|---|
| `Stat` | Any label + number (+ unit). Sizes `sm`/`md`/`lg`/`xl`. |
| `RunnerAvatar` | Any person. Initials on their colour, live dot when running. |
| `RouteMap` | A run or loop drawn to scale from lat/lng. |
| `PhoneSheet` | **Every** modal: iOS sheet with grab handle, title, 44pt close, Escape. Portals to the phone screen. Do not use shadcn `Dialog` (it escapes the phone frame). |
| `Toast` | Confirmations. Pass `action: { label: "Undo", onClick }` for reversible actions. |
| `RunMomentCard` (`CaptureCard.tsx`) | Peak moments during a run: `capture`, `battle` (big) and `split` (quiet). |
| `ActivityCard`, `ActivityDetail`, `SplitsTable` | Feed items and the run page. |
| `BattleStrip`, `BattleSheet` | Deal Battles on perk cards. |
| `RunRecap` | The animated recap card and its compact history bar. |

Formatting helpers live in `src/lib/runStats.ts` (`formatClock`, `formatPace`,
`formatDuration`…) and battle maths in `src/lib/battles.ts`. Don't re-implement them.

## 3. Layout and navigation

- **Map first.** The map is always behind; content lives in the bottom sheet
  (`PaolaApp.tsx`). The sheet expands to `top-12` for any tab except Map.
- **Tab bar:** Map · Feed · **Record** (centre, `bg-brand`) · Ranks · Perks.
  Five slots, no more. The profile is the avatar at the top right (utility nav).
  A new feature goes inside an existing tab, a sheet, or You, not a new tab.
- **One primary action per screen** (filled `Button`); everything else is
  `outline`, `ghost` or a text button.
- **Segmented controls:** a `rounded-full bg-muted p-1` track with
  `role="radiogroup"` buttons; the selected one gets `bg-background shadow-sm`
  and `font-semibold` (not colour alone).
- **Keep it simple.** Each screen answers one question. Before adding a card,
  ask what you can remove. No promo tiles inside other features.

## 4. Feeling: peaks, feedback, copy

- **Peak-end rule:** design the highest moment and the last moment of a flow.
  A territory capture gets `RunMomentCard` with `capture` and a short vibration; a
  saved run ends on the "Nice run" celebration, never on a form.
- **Feedback:** acknowledge every action. Prefer **Undo** over "Are you sure?".
  Toasts auto-dismiss after 4s (6s with Undo).
- **Von Restorff:** only one highlighted element per card or section (for
  example the battle strip). If everything is highlighted, nothing is.
- **Zeigarnik:** show at most one open loop with a clear next step
  ("1 lap to pass Marcus", "5.2 km to go"), never a dead-end progress bar.
- **Copy voice:** short, warm and plain. Empty states say what belongs there and
  offer the action ("Your runs will show up here. Record your first run").
  Errors own the problem and give one next step. Sentence case everywhere.
- **Care:** wellbeing content uses `care` colours, never diagnoses, and keeps
  the helplines visible in the Care Hub. Competitive features must stay
  healthy: score effort (laps, distance), not speed, cap daily counts, and
  give everyone who takes part something.

## 5. Accessibility

- Contrast: text 4.5:1, large text and icons 3:1 (all tokens above pass).
- Every icon-only button has `aria-label`; toggles use `aria-pressed`,
  `aria-checked` or `aria-current`.
- Dynamic results use `role="status"` / `aria-live="polite"`.
- Don't convey state by colour alone; don't go below 12px.

## 6. Before you finish: checklist

1. Tokens only: no raw hex, no `text-[10px]`/`text-[11px]`, orange text uses `primary`.
2. Reused `Stat`, `RunnerAvatar`, `PhoneSheet`, `Toast` where they fit.
3. One primary action; targets at least 44px; the active state is not colour-only.
4. Empty, loading and error states written in the PaoLa voice.
5. Motion: right easing, under 700ms, transform/opacity only, works with reduced motion.
6. `npx tsc --noEmit` and `npx eslint src` pass.
7. Open it at `npm run dev` inside the phone frame and click through the flow,
   including the moment it ends on.
