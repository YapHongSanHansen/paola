"use client";

import { useEffect, useState } from "react";
import { LatLng } from "@/data/apuPlayArea";

export type LocationState =
  | { kind: "waiting" }
  | { kind: "needs-https" }
  | { kind: "denied" }
  | { kind: "unavailable" }
  | { kind: "found"; position: LatLng; accuracyM: number };

/** Watches the device's GPS. Browsers only allow this on https:// or localhost. */
export function useGeolocation(): LocationState {
  const [location, setLocation] = useState<LocationState>({ kind: "waiting" });

  useEffect(() => {
    // Feature checks run after mount so server and client render the same first frame.
    const blocked: LocationState | null = !window.isSecureContext
      ? { kind: "needs-https" }
      : !("geolocation" in navigator)
      ? { kind: "unavailable" }
      : null;
    if (blocked) {
      const id = setTimeout(() => setLocation(blocked), 0);
      return () => clearTimeout(id);
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) =>
        setLocation({
          kind: "found",
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          accuracyM: pos.coords.accuracy,
        }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) setLocation({ kind: "denied" });
        else if (err.code === err.POSITION_UNAVAILABLE) setLocation({ kind: "unavailable" });
        // TIMEOUT: keep waiting, watchPosition keeps trying.
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return location;
}
