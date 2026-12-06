"use client";

import React, { useEffect, useRef, useState } from "react";
import { KeyRound } from "lucide-react";
import {
  APU_3D_RADIUS_KM,
  APU_BOUNDS,
  APU_CENTER,
  APU_RADIUS_PATH,
  LatLng,
  distanceKm,
} from "@/data/apuPlayArea";
import { LANDMARKS } from "@/data/landmarks";
import { Territory } from "@/data/territories";
import { LocationState } from "@/hooks/useGeolocation";
import { LandmarkModels, WebGLOverlayViewClass, addLandmarkModels } from "@/components/landmarkModels";

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
// A vector Map ID turns on tilt and Google's 3D buildings. DEMO_MAP_ID is
// Google's shared test ID; create your own in Google Cloud for production.
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

/** Camera used for the tilted 3D view (3D buildings appear from about zoom 16.5). */
const VIEW_3D = { minZoom: 17, tilt: 60, heading: 30 };

const isIn3dZone = (p: LatLng) => distanceKm(p, APU_CENTER) <= APU_3D_RADIUS_KM;

// Minimal typings for the parts of the Maps JavaScript API used here.
interface GoogleOverlay {
  setMap(map: unknown): void;
}
interface GooglePolygon extends GoogleOverlay {
  setOptions(options: object): void;
}
interface GooglePolyline extends GoogleOverlay {
  setPath(path: LatLng[]): void;
}
interface GoogleCircle extends GoogleOverlay {
  setCenter(center: LatLng): void;
  setRadius(meters: number): void;
}
interface GoogleMap {
  panTo(center: LatLng): void;
  moveCamera(camera: { center?: LatLng; zoom?: number; tilt?: number; heading?: number }): void;
  getZoom(): number | undefined;
  getCenter(): { lat(): number; lng(): number } | undefined;
  addListener(event: "zoom_changed" | "idle", handler: () => void): unknown;
}
interface GoogleMapsLibrary {
  Map: new (element: HTMLElement, options: object) => GoogleMap;
  Polygon: new (options: object) => GooglePolygon;
  Polyline: new (options: object) => GooglePolyline;
  Circle: new (options: object) => GoogleCircle;
  WebGLOverlayView: WebGLOverlayViewClass;
}

interface GoogleAdvancedMarker {
  map: unknown;
  content: Node | null;
  title: string;
  addEventListener(type: "gmp-click", handler: () => void): void;
}
interface GoogleMarkerLibrary {
  AdvancedMarkerElement: new (options: object) => GoogleAdvancedMarker;
}

/** A shop with a run-to-unlock perk, pinned on the map. */
export interface PerkPin {
  id: string;
  name: string;
  position: LatLng;
  unlocked: boolean;
}

/** The pin's look: an orange "!" while the perk is locked, a green "%" once it's yours. */
function perkPinElement(unlocked: boolean): HTMLElement {
  const el = document.createElement("div");
  el.className = unlocked
    ? "flex size-11 animate-pop items-center justify-center rounded-full bg-success text-title3 font-bold text-white shadow-lg ring-3 ring-white"
    : "flex size-11 animate-pop items-center justify-center rounded-full bg-brand text-title2 font-bold text-white shadow-lg ring-3 ring-white";
  el.textContent = unlocked ? "%" : "!";
  return el;
}

declare global {
  interface Window {
    google?: { maps: { importLibrary(name: "maps" | "marker"): Promise<unknown> } };
    __paolaGoogleMapsReady?: () => void;
  }
}

let mapsLibraryPromise: Promise<GoogleMapsLibrary> | null = null;

/** Loads the Maps JavaScript API once with Google's script tag. */
function loadMapsLibrary(apiKey: string): Promise<GoogleMapsLibrary> {
  mapsLibraryPromise ??= new Promise<void>((resolve, reject) => {
    if (window.google?.maps) return resolve();
    window.__paolaGoogleMapsReady = () => resolve();
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&v=weekly&loading=async&callback=__paolaGoogleMapsReady`;
    script.async = true;
    script.onerror = () => reject(new Error("Google Maps script failed to load"));
    document.head.appendChild(script);
  })
    .then(async () => {
      const maps = window.google?.maps;
      if (!maps) throw new Error("Google Maps did not initialise");
      return (await maps.importLibrary("maps")) as GoogleMapsLibrary;
    })
    .catch((err) => {
      mapsLibraryPromise = null; // allow a retry on the next mount
      throw err;
    });
  return mapsLibraryPromise;
}

/** Metres covered by one screen pixel near APU at this zoom level. */
function metersPerPixel(zoom: number): number {
  return (156543.03392 * Math.cos((APU_CENTER.lat * Math.PI) / 180)) / 2 ** zoom;
}

interface PlayMapProps {
  className?: string;
  territories: Territory[];
  /** Map colour for each territory owner id. */
  ownerColors: Record<string, string>;
  /** A territory to outline more strongly, e.g. one just captured. */
  highlightId?: string | null;
  location: LocationState;
  /** Demo runner position (orange dot) while a demo run is active. */
  runner: LatLng | null;
  /** The current run's route. */
  trail: LatLng[];
  /** Change the nonce to pan the map to a position. */
  focus: { position: LatLng; nonce: number } | null;
  /** Tilt the map to show 3D buildings while it's within APU_3D_RADIUS_KM of APU. */
  view3d: boolean;
  onCenterChange?: (center: LatLng) => void;
  /** Called when the map centre moves into or out of the 3D zone (APU_3D_RADIUS_KM). */
  on3dZoneChange?: (inside: boolean) => void;
  /** Shops with run-to-unlock perks: "!" pins until you've run far enough. */
  perkPins?: PerkPin[];
  /** Called when a perk pin is tapped. */
  onPerkClick?: (perkId: string) => void;
}

interface Built {
  map: GoogleMap;
  lib: GoogleMapsLibrary;
}

export default function PlayMap({
  className = "",
  territories,
  ownerColors,
  highlightId,
  location,
  runner,
  trail,
  focus,
  view3d,
  onCenterChange,
  on3dZoneChange,
  perkPins,
  onPerkClick,
}: PlayMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [built, setBuilt] = useState<Built | null>(null);
  const [loadError, setLoadError] = useState(false);
  const onCenterChangeRef = useRef(onCenterChange);
  const onPerkClickRef = useRef(onPerkClick);
  const on3dZoneChangeRef = useRef(on3dZoneChange);
  const view3dRef = useRef(view3d);
  const inZoneRef = useRef(true); // the map opens on APU

  useEffect(() => {
    onCenterChangeRef.current = onCenterChange;
    on3dZoneChangeRef.current = on3dZoneChange;
    onPerkClickRef.current = onPerkClick;
    view3dRef.current = view3d;
  }, [onCenterChange, on3dZoneChange, onPerkClick, view3d]);

  // Create the map once, with the play-area edge.
  useEffect(() => {
    const container = containerRef.current;
    if (!API_KEY || !container) return;
    let cancelled = false;
    const overlays: GoogleOverlay[] = [];
    let landmarks: LandmarkModels | null = null;

    loadMapsLibrary(API_KEY)
      .then((lib) => {
        if (cancelled) return;
        const map = new lib.Map(container, {
          center: APU_CENTER,
          zoom: 14,
          minZoom: 13,
          // Panning stops at the box around the 5 km play-area circle.
          restriction: { latLngBounds: APU_BOUNDS, strictBounds: true },
          mapId: MAP_ID,
          renderingType: "VECTOR",
          tiltInteractionEnabled: true,
          headingInteractionEnabled: true,
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "greedy",
        });

        // Shade everything outside the play area and outline its edge.
        const pad = 0.2; // degrees past the pan limit, always off-screen
        overlays.push(
          new lib.Polygon({
            map,
            paths: [
              [
                { lat: APU_BOUNDS.north + pad, lng: APU_BOUNDS.west - pad },
                { lat: APU_BOUNDS.north + pad, lng: APU_BOUNDS.east + pad },
                { lat: APU_BOUNDS.south - pad, lng: APU_BOUNDS.east + pad },
                { lat: APU_BOUNDS.south - pad, lng: APU_BOUNDS.west - pad },
              ],
              APU_RADIUS_PATH,
            ],
            fillColor: "#0F172A",
            fillOpacity: 0.18,
            strokeWeight: 0,
            clickable: false,
          }),
          new lib.Polygon({
            map,
            paths: APU_RADIUS_PATH,
            fillOpacity: 0,
            strokeColor: "#FC4C02",
            strokeOpacity: 0.7,
            strokeWeight: 2,
            clickable: false,
          })
        );

        // Hi3D landmark models (public/models/).
        landmarks = addLandmarkModels(map, lib.WebGLOverlayView, LANDMARKS);
        // Development only: lets screenshot scripts move the camera.
        if (process.env.NODE_ENV === "development") {
          (window as Window & { __paolaMap?: GoogleMap }).__paolaMap = map;
        }

        map.addListener("idle", () => {
          const c = map.getCenter();
          if (!c) return;
          const center = { lat: c.lat(), lng: c.lng() };
          onCenterChangeRef.current?.(center);
          landmarks?.loadNear(center, map.getZoom() ?? 14);

          // Only react when crossing the 3D zone's edge, so a tilt the
          // user sets by hand inside the zone is left alone.
          const inZone = isIn3dZone(center);
          if (inZone === inZoneRef.current) return;
          inZoneRef.current = inZone;
          on3dZoneChangeRef.current?.(inZone);
          if (view3dRef.current) {
            map.moveCamera(inZone ? { tilt: VIEW_3D.tilt } : { tilt: 0, heading: 0 });
          }
        });
        setBuilt({ map, lib });
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
      overlays.forEach((o) => o.setMap(null));
      landmarks?.remove();
    };
  }, []);

  // Perk pins: "!" while locked, "%" once unlocked. Tapping one opens Perks.
  const perkMarkers = useRef(new Map<string, { marker: GoogleAdvancedMarker; unlocked: boolean }>());
  useEffect(() => {
    if (!built || !window.google?.maps) return;
    let cancelled = false;
    window.google.maps
      .importLibrary("marker")
      .then((lib) => {
        if (cancelled) return;
        const { AdvancedMarkerElement } = lib as GoogleMarkerLibrary;
        const markers = perkMarkers.current;
        const pins = perkPins ?? [];
        const keep = new Set(pins.map((p) => p.id));
        markers.forEach((m, id) => {
          if (!keep.has(id)) {
            m.marker.map = null;
            markers.delete(id);
          }
        });
        for (const pin of pins) {
          const title = `${pin.name}: ${pin.unlocked ? "perk unlocked" : "run to unlock a perk"}`;
          const existing = markers.get(pin.id);
          if (existing) {
            if (existing.unlocked !== pin.unlocked) {
              existing.marker.content = perkPinElement(pin.unlocked);
              existing.marker.title = title;
              existing.unlocked = pin.unlocked;
            }
            continue;
          }
          const marker = new AdvancedMarkerElement({
            map: built.map,
            position: pin.position,
            content: perkPinElement(pin.unlocked),
            title,
            gmpClickable: true,
            zIndex: 20,
          });
          marker.addEventListener("gmp-click", () => onPerkClickRef.current?.(pin.id));
          markers.set(pin.id, { marker, unlocked: pin.unlocked });
        }
      })
      .catch((err) => console.warn("PaoLa: perk pins couldn't load", err));
    return () => {
      cancelled = true;
    };
  }, [built, perkPins]);

  useEffect(() => {
    const markers = perkMarkers.current;
    return () => markers.forEach((m) => (m.marker.map = null));
  }, []);

  // Territories, coloured by owner.
  const territoryPolys = useRef(new Map<string, GooglePolygon>());
  useEffect(() => {
    if (!built) return;
    const polys = territoryPolys.current;
    const keep = new Set(territories.map((t) => t.id));
    polys.forEach((poly, id) => {
      if (!keep.has(id)) {
        poly.setMap(null);
        polys.delete(id);
      }
    });
    for (const t of territories) {
      const color = ownerColors[t.ownerId] ?? "#94A3B8";
      const style = {
        paths: t.path,
        fillColor: color,
        fillOpacity: t.id === highlightId ? 0.5 : 0.32,
        strokeColor: color,
        strokeOpacity: 0.95,
        strokeWeight: t.id === highlightId ? 4 : 2,
        zIndex: t.id === highlightId ? 3 : 1,
      };
      const existing = polys.get(t.id);
      if (existing) existing.setOptions(style);
      else polys.set(t.id, new built.lib.Polygon({ map: built.map, clickable: false, ...style }));
    }
  }, [built, territories, ownerColors, highlightId]);

  // Run trail.
  const trailLine = useRef<GooglePolyline | null>(null);
  useEffect(() => {
    if (!built) return;
    trailLine.current ??= new built.lib.Polyline({
      map: built.map,
      strokeColor: "#FC4C02",
      strokeOpacity: 1,
      strokeWeight: 5,
      zIndex: 5,
      clickable: false,
    });
    trailLine.current.setPath(trail);
  }, [built, trail]);

  // Dots: demo runner (orange) and your GPS position (blue, with accuracy halo).
  const runnerDot = useRef<GoogleCircle | null>(null);
  const userDot = useRef<GoogleCircle | null>(null);
  const userHalo = useRef<GoogleCircle | null>(null);
  useEffect(() => {
    if (!built) return;
    const { map, lib } = built;
    const dotRadius = () => 7 * metersPerPixel(map.getZoom() ?? 14);
    const dot = (color: string) =>
      new lib.Circle({
        map: null,
        center: APU_CENTER,
        radius: dotRadius(),
        fillColor: color,
        fillOpacity: 1,
        strokeColor: "#FFFFFF",
        strokeWeight: 3,
        zIndex: 10,
        clickable: false,
      });
    runnerDot.current = dot("#FC4C02");
    userDot.current = dot("#2563EB");
    userHalo.current = new lib.Circle({
      map: null,
      center: APU_CENTER,
      radius: 20,
      fillColor: "#3B82F6",
      fillOpacity: 0.15,
      strokeWeight: 0,
      clickable: false,
    });
    map.addListener("zoom_changed", () => {
      runnerDot.current?.setRadius(dotRadius());
      userDot.current?.setRadius(dotRadius());
    });
  }, [built]);

  useEffect(() => {
    if (!built || !runnerDot.current) return;
    if (runner) {
      runnerDot.current.setCenter(runner);
      runnerDot.current.setMap(built.map);
    } else {
      runnerDot.current.setMap(null);
    }
  }, [built, runner]);

  useEffect(() => {
    if (!built || !userDot.current || !userHalo.current) return;
    if (location.kind === "found") {
      userDot.current.setCenter(location.position);
      userHalo.current.setCenter(location.position);
      userHalo.current.setRadius(location.accuracyM);
      userDot.current.setMap(built.map);
      userHalo.current.setMap(built.map);
    } else {
      userDot.current.setMap(null);
      userHalo.current.setMap(null);
    }
  }, [built, location]);

  useEffect(() => {
    if (built && focus) built.map.panTo(focus.position);
  }, [built, focus]);

  useEffect(() => {
    if (!built) return;
    const { map } = built;
    if (view3d) {
      // Outside the 3D zone, fly back to APU.
      const c = map.getCenter();
      const center = c ? { lat: c.lat(), lng: c.lng() } : APU_CENTER;
      map.moveCamera({
        center: isIn3dZone(center) ? center : APU_CENTER,
        zoom: Math.max(map.getZoom() ?? 14, VIEW_3D.minZoom),
        tilt: VIEW_3D.tilt,
        heading: VIEW_3D.heading,
      });
    } else {
      map.moveCamera({ tilt: 0, heading: 0 });
    }
  }, [built, view3d]);

  if (!API_KEY) {
    return (
      <div className={`flex items-center justify-center p-6 bg-slate-100 ${className}`}>
        <section className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm max-w-[360px]">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <KeyRound className="w-4 h-4 text-[#FC4C02]" /> Add a Google Maps key
          </div>
          <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-700">
            <li>
              In Google Cloud Console, enable the <b>Maps JavaScript API</b>.
            </li>
            <li>Create an API key and restrict it to your website.</li>
            <li>
              Add it to <code className="font-mono">.env.local</code> as{" "}
              <code className="font-mono break-all">
                NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
              </code>
              , then restart <code className="font-mono">npm run dev</code>.
            </li>
          </ol>
        </section>
      </div>
    );
  }

  return (
    <div className={`bg-slate-100 ${className}`}>
      <div ref={containerRef} className="h-full w-full" />
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-slate-600 bg-slate-100">
          Google Maps couldn&apos;t load. Check your API key and that the Maps
          JavaScript API is enabled.
        </div>
      )}
    </div>
  );
}
