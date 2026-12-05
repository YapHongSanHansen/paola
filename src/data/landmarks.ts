import { APU_CENTER, LatLng } from "@/data/apuPlayArea";

/**
 * 3D landmark models shown on the map. The models are made with Hi3D
 * (image → 3D, GLB) and live in public/models/.
 */
export interface Landmark {
  id: string;
  name: string;
  /** Where the model stands. */
  position: LatLng;
  /** GLB file, served from public/. */
  modelUrl: string;
  /** The model is scaled so its widest side (seen from above) is this many metres. */
  sizeM: number;
  /** Height of the model's base above the ground, in metres. */
  altitudeM: number;
  /** Which way the model's front faces, in degrees clockwise from north. */
  headingDeg: number;
}

export const LANDMARKS: Landmark[] = [
  {
    id: "apu",
    name: "APU campus",
    position: APU_CENTER,
    modelUrl: "/models/apu.glb",
    sizeM: 110,
    altitudeM: 0, // stands on the ground
    headingDeg: 210,
  },
];
