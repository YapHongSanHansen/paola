<div align="center">

# PaoLa

**Run · Capture · Care**

Territory running for students. Claim your campus, one run at a time.

![Next.js](https://img.shields.io/badge/Next.js-16.4-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)
![Status](https://img.shields.io/badge/status-prototype-FC4C02)

[About](#about) · [Features](#features) · [Quick start](#quick-start) · [Roadmap](#roadmap) · [API keys](#api-keys) · [3D assets](#3d-assets-with-hi3d) · [Project structure](#project-structure)

</div>

## About

PaoLa turns your campus into a game board. You run to claim zones for yourself, your hall, and your university, and classmates can steal them back.

Strava is built for tracking runs. KYRO showed that turning runs into territory makes running more fun. PaoLa takes the territory idea and builds it around student life:

- **Campus territory.** The map is split into zones such as the library, the sports field, and the halls. Run through a zone to capture it.
- **University vs university.** Students sign up with their university email, so every capture counts toward their university, faculty, and hall.
- **Student perks.** Cafés, physios, and sports shops near campus offer deals that unlock when you hold their zone.
- **Care built in.** The app has a mood check-in, links to campus counselling and peer-support run crews, and safe, well-lit routes. It never diagnoses anything.

> [!NOTE]
> **PaoLa is an early prototype.** It runs in the browser on mock data. There are no accounts, no real GPS, and nothing is saved.

## Features

The prototype runs inside an iPhone 16 Pro Max frame and uses sample data from Kuala Lumpur.

PaoLa opens on a full-screen Google Map of the 5 km play area around APU. Every runner's territory is drawn in their colour, and a panel at the bottom holds the rest of the app.

| Section | What it does |
| --- | --- |
| **Home** | The map, your live location, and who owns the area in the middle of the map. Switch between *Everyone* and *My Territory*. |
| **Run** (orange button) | Run a closed loop along the roads and the area inside becomes yours. Rival territories inside your loop change hands. |
| **Feed** | Your runs and your friends' runs, with kudos |
| **Ranks** | This week's leaderboard by territory (km²) or distance, plus recent captures |
| **Shops** | Perks from shops near campus, plus a *Merchant Studio* preview |

The heart button on the map opens the **Care Hub** wellbeing check-in. After each run, a summary shows your stats and the territory you captured.

**Real GPS or demo:** on a phone opened from an `https://` link, inside the play area, a run uses your real GPS. Anywhere else, the Run button plays a demo lap around APU that captures Marcus's *APU Campus Loop*.

## Quick start

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Roadmap

- [x] Clickable prototype with mock data
- [x] **Real campus map:** Google Map around APU, limited to a 5 km play area, with your live location
- [ ] **Accounts:** sign-up limited to university email addresses
- [ ] **Database:** save users, runs, zones, and zone owners
- [x] **Real GPS runs:** record your route and capture the area inside each closed loop (works in the browser while the screen is on)
- [ ] **Leagues:** hall vs hall, faculty vs faculty, university vs university
- [ ] **Mobile app:** keep recording runs when the screen is off
- [ ] **Merchant onboarding:** let shops near campus publish their own deals

> [!NOTE]
> **How capture works:** runners move along roads, so your GPS route follows them. When your route comes back within 30 m of where it passed earlier (at least 200 m back), the loop is closed and the area inside becomes yours.

## API keys

**The prototype needs no API keys.** Add each key only when you build the feature that uses it.

| Service | Used for | Environment variables |
| --- | --- | --- |
| [Google Maps](https://developers.google.com/maps/documentation/javascript) | The real map around APU, with 3D buildings | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` |
| [Clerk](https://clerk.com) | Sign-up and login with university email | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` |
| [Neon](https://neon.com) | Postgres database. Its PostGIS extension works out which zones a route crosses. | `DATABASE_URL` |
| Hi3D via [fal.ai](https://fal.ai/models/hitem3d/hi3d/v3.0/image-to-3d) *(optional)* | Making 3D models inside the app | `FAL_KEY` |
| [Strava API](https://developers.strava.com) *(optional)* | Importing past runs | `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` |

GPS needs no key, because the browser's Geolocation API is free.

### Setup

Clerk and Neon install through the Vercel Marketplace, which creates their keys for you:

```bash
vercel login
vercel link
vercel integration add clerk
vercel integration add neon
vercel env pull .env.local
```

For Google Maps:

1. In [Google Cloud Console](https://console.cloud.google.com/google/maps-apis), create a project and enable the **Maps JavaScript API**. Google asks you to attach a billing account, but map loads have a free monthly allowance (about 10,000 a month).
2. Create an API key. Under **Application restrictions**, choose **Websites** and add `http://localhost:3000/*` plus your live site's URL. Under **API restrictions**, allow only the Maps JavaScript API.
3. Optionally, set a daily quota under **Quotas** so the key can never run up a bill.
4. Add the key to `.env.local` and restart `npm run dev`.
5. For your own 3D map, go to **Map Management**, create a Map ID with map type **JavaScript** and **Vector**, and add it as `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`. Until you do, PaoLa uses Google's shared `DEMO_MAP_ID`, which is fine for testing. Google doesn't let a Map ID map be styled from code, so to hide shop pins, attach a map style to your Map ID in the console.

The **3D** button tilts the map so buildings stand up, within 2 km of APU (`APU_3D_RADIUS_KM`). Farther out the map lies flat again. On a phone, drag with two fingers to tilt or rotate.

A key can't be limited to a location. Instead, the map itself is locked to 5 km around APU (`APU_RADIUS_KM` in `src/data/apuPlayArea.ts`).

Your live location only works over `https://` (or on `localhost`). To use PaoLa on your phone while running, open it from an `https://` link, such as a Vercel deployment.

Your `.env.local` file will end up looking like this:

```dotenv
# Required as the app grows
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
DATABASE_URL=

# Optional
FAL_KEY=
STRAVA_CLIENT_ID=
STRAVA_CLIENT_SECRET=
```

> [!CAUTION]
> **Keep secret keys secret.** Git already ignores `.env*` files, so never commit them. Only variables that start with `NEXT_PUBLIC_` are sent to the browser. Use the other keys only in server code.

> [!WARNING]
> **Two limits to plan around:**
> - **GPS on the web:** a web page only records a run while it's open with the screen on. Background recording, the way Strava and KYRO do it, needs a native mobile app.
> - **Strava data:** Strava's API agreement only lets an app show a user's Strava data to that same user. A territory game shows runs to other players, so imported Strava runs probably can't be used to claim territory. Read Strava's current agreement before you build this.

## 3D assets with Hi3D

[Hi3D](https://www.hi3d.ai) turns an image into a 3D model. In PaoLa you could use it for:

- a PaoLa mascot or runner avatar
- trophies and badges for capturing zones
- 3D landmarks for campus zones, such as the library

**You don't need an API key for this.** Make the models on the Hi3D website and add them to the app as files:

1. Generate a model in the [Hi3D workspace](https://www.hi3d.ai/workspace?panel=generate-3d) from an image or sketch.
2. Download it as a `.glb` file.
3. Save it in `public/models/`, for example `public/models/mascot.glb`.
4. Display it with [`<model-viewer>`](https://modelviewer.dev) or [React Three Fiber](https://r3f.docs.pmnd.rs). Neither is installed yet.
5. Make the file smaller so it loads fast on mobile data:

   ```bash
   npx @gltf-transform/cli optimize input.glb output.glb
   ```

> [!TIP]
> You only need the Hi3D API (`FAL_KEY`) if students will create their own 3D items inside the app. Each model you generate this way costs money, so leave it out of the core app. Also check that your Hi3D plan allows commercial use.

## Project structure

```
src/
├── app/
│   ├── layout.tsx              # Metadata, viewport, global styles
│   ├── page.tsx                # Renders <PaolaApp />
│   └── globals.css
├── components/
│   ├── PaolaApp.tsx            # Map-first layout, bottom panel, run + capture logic
│   ├── IPhone16ProMaxShell.tsx # Phone frame + Dynamic Island run timer
│   ├── FeedTab.tsx
│   ├── PlayMap.tsx             # Full-screen Google Map: territories, route, GPS dot
│   ├── RunSheet.tsx            # Live run stats in the bottom panel
│   ├── LeaderboardTab.tsx
│   ├── MerchantsTab.tsx        # Perks + Merchant Studio
│   ├── WellbeingModal.tsx      # Care Hub
│   └── PostRunSummaryModal.tsx
├── data/
│   ├── apuPlayArea.ts          # APU location, 5 km play area, distance/area helpers
│   ├── territories.ts          # Mock territories (real road loops near APU) + demo lap
│   └── mockData.ts             # Mock runners, runs, shops, and services
├── hooks/
│   └── useGeolocation.ts       # Watches the phone's GPS
├── lib/
│   └── loopCapture.ts          # Detects closed loops and walks the demo lap
└── types/
    └── paola.ts                # Shared TypeScript types
```

To change the zones, friends, shops, or demo route, edit `src/data/mockData.ts`.
