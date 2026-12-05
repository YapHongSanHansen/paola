import { LatLng } from "@/data/apuPlayArea";

/**
 * A claimed area. `ownerId` is a runner id from the server, or "you" for the
 * runner using this phone. Territories now come live from the server
 * (src/server/world.ts), not from this file.
 */
export interface Territory {
  id: string;
  name: string;
  ownerId: string;
  path: LatLng[];
}

const toPath = (points: [number, number][]): LatLng[] =>
  points.map(([lat, lng]) => ({ lat, lng }));

/**
 * The demo run: one lap of the roads around APU (about 1.9 km), traced from an
 * OpenStreetMap walking route (© OpenStreetMap contributors, ODbL). It starts
 * and finishes at the same corner, so it closes one loop.
 */
export const DEMO_RUN_LOOP: LatLng[] = toPath([[3.056586, 101.699245], [3.056858, 101.699334], [3.057017, 101.70001], [3.057195, 101.700791], [3.057251, 101.702141], [3.056948, 101.702672], [3.056912, 101.70309], [3.055107, 101.703268], [3.055149, 101.70384], [3.054041, 101.703918], [3.054002, 101.703385], [3.053437, 101.703463], [3.053181, 101.70337], [3.052551, 101.702478], [3.052494, 101.702283], [3.052476, 101.699601], [3.053323, 101.699592], [3.054813, 101.699266], [3.055998, 101.698764], [3.056121, 101.698976]]);
