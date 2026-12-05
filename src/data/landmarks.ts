import { APU_CENTER, LatLng } from "@/data/apuPlayArea";

/**
 * 3D landmark models shown on the map. The models are made with Hi3D
 * (image → 3D, GLB) and live in public/models/. Positions and footprints come
 * from each building's OpenStreetMap outline.
 */
export interface Landmark {
  id: string;
  name: string;
  /** Where the model stands (the centre of its footprint). */
  position: LatLng;
  /** GLB file, served from public/. */
  modelUrl: string;
  /** Length of the footprint's long side, in metres. */
  lengthM: number;
  /** Width of the footprint's short side. Leave out to keep the model's proportions. */
  widthM?: number;
  /** Height in metres. Leave out to keep the model's proportions. */
  heightM?: number;
  /** Height of the model's base above the ground, in metres. */
  altitudeM: number;
  /**
   * Which way the model's front (+z) faces, in degrees clockwise from north.
   * Its x axis then lies along headingDeg − 90°. Turn the model so its long
   * side matches the footprint's long side.
   */
  headingDeg: number;
}

export const LANDMARKS: Landmark[] = [
  {
    id: "apu",
    name: "APU campus",
    position: APU_CENTER,
    modelUrl: "/models/apu.glb",
    lengthM: 110,
    altitudeM: 0,
    headingDeg: 210,
  },
  {
    id: "pavilion",
    name: "Pavilion Bukit Jalil",
    // OSM way 1010118636: 539 × 202 m, long side at 133°.
    position: { lat: 3.050681, lng: 101.671004 },
    modelUrl: "/models/pavilion.glb",
    lengthM: 539,
    widthM: 202,
    heightM: 40,
    altitudeM: 0,
    headingDeg: 43, // long side along 313°/133°; entrance faces north-east, towards APU
  },
  {
    id: "lrt-bukit-jalil",
    name: "Bukit Jalil LRT station",
    // OSM way 24375074 (SP17 Bukit Jalil): 110 × 84 m, long side at 111°.
    position: { lat: 3.058145, lng: 101.692196 },
    modelUrl: "/models/lrt.glb",
    lengthM: 110,
    widthM: 84,
    heightM: 24,
    altitudeM: 0,
    headingDeg: 111, // this model is longest along its z axis (the track), which faces headingDeg
  },
  {
    id: "stadium",
    name: "Bukit Jalil National Stadium",
    // OSM way 24691651 (TM Stadium Nasional): 286 × 225 m, long side north–south.
    position: { lat: 3.054677, lng: 101.691337 },
    modelUrl: "/models/stadium.glb",
    lengthM: 286,
    widthM: 225,
    heightM: 45,
    altitudeM: 0,
    headingDeg: 0, // the model's long (z) axis runs north–south
  },
];
