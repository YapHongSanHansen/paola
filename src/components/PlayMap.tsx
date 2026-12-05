"use client";

import React, { useEffect, useRef, useState } from "react";
import { KeyRound } from "lucide-react";
import {
  APU_BOUNDS,
  APU_CENTER,
  APU_RADIUS_PATH,
  LatLng,
} from "@/data/apuPlayArea";
import { RUNNER_PROFILES } from "@/data/mockData";
import { Territory } from "@/data/territories";
import { LocationState } from "@/hooks/useGeolocation";

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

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
  getZoom(): number | undefined;
  getCenter(): { lat(): number; lng(): number } | undefined;
  addListener(event: "zoom_changed" | "idle", handler: () => void): unknown;
}
interface GoogleMapsLibrary {
  Map: new (element: HTMLElement, options: object) => GoogleMap;
  Polygon: new (options: object) => GooglePolygon;
  Polyline: new (options: object) => GooglePolyline;
  Circle: new (options: object) => GoogleCircle;
}

declare global {
  interface Window {
    google?: { maps: { importLibrary(name: "maps"): Promise<unknown> } };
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
  /** A territory to outline more strongly, e.g. one just captured. */
  highlightId?: string | null;
  location: LocationState;
  /** Demo runner position (orange dot) while a demo run is active. */
  runner: LatLng | null;
  /** The current run's route. */
  trail: LatLng[];
  /** Change the nonce to pan the map to a position. */
  focus: { position: LatLng; nonce: number } | null;
  onCenterChange?: (center: LatLng) => void;
}

interface Built {
  map: GoogleMap;
  lib: GoogleMapsLibrary;
}

export default function PlayMap({
  className = "",
  territories,
  highlightId,
  location,
  runner,
  trail,
  focus,
  onCenterChange,
}: PlayMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [built, setBuilt] = useState<Built | null>(null);
  const [loadError, setLoadError] = useState(false);
  const onCenterChangeRef = useRef(onCenterChange);

  useEffect(() => {
    onCenterChangeRef.current = onCenterChange;
  }, [onCenterChange]);

  // Create the map once, with the play-area edge.
  useEffect(() => {
    const container = containerRef.current;
    if (!API_KEY || !container) return;
    let cancelled = false;
    const overlays: GoogleOverlay[] = [];

    loadMapsLibrary(API_KEY)
      .then((lib) => {
        if (cancelled) return;
        const map = new lib.Map(container, {
          center: APU_CENTER,
          zoom: 14,
          minZoom: 13,
          // Panning stops at the box around the 5 km play-area circle.
          restriction: { latLngBounds: APU_BOUNDS, strictBounds: true },
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "greedy",
          styles: [{ featureType: "poi.business", stylers: [{ visibility: "off" }] }],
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

        map.addListener("idle", () => {
          const c = map.getCenter();
          if (c) onCenterChangeRef.current?.({ lat: c.lat(), lng: c.lng() });
        });
        setBuilt({ map, lib });
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
      overlays.forEach((o) => o.setMap(null));
    };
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
      const color = RUNNER_PROFILES[t.ownerId].color;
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
  }, [built, territories, highlightId]);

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
