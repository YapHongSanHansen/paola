import { APU_CENTER, LatLng, distanceKm, toMeters } from "@/data/apuPlayArea";
import type { Landmark } from "@/data/landmarks";

/*
 * Draws the 3D landmark models (GLB) on the vector Google Map with three.js,
 * inside the map's own WebGL context (Google's WebGLOverlayView). The map's
 * 3D buildings and the models share one depth buffer, so they hide each other
 * correctly when the map is tilted.
 */

// Minimal typings for the parts of WebGLOverlayView used here.
interface CoordinateTransformer {
  fromLatLngAltitude(p: { lat: number; lng: number; altitude: number }): ArrayLike<number>;
}
export interface GoogleWebGLOverlayView {
  onAdd: () => void;
  onContextRestored: (options: { gl: WebGLRenderingContext }) => void;
  onDraw: (options: { gl: WebGLRenderingContext; transformer: CoordinateTransformer }) => void;
  onContextLost: () => void;
  onRemove: () => void;
  requestRedraw(): void;
  setMap(map: unknown): void;
}
export type WebGLOverlayViewClass = new () => GoogleWebGLOverlayView;

/** A model is downloaded once the map is zoomed in at least this far… */
const LOAD_MIN_ZOOM = 15;
/** …with its centre within this distance of the model. */
const LOAD_RADIUS_KM = 2.5;

export interface LandmarkModels {
  /** Call when the map stops moving: downloads models near the view. */
  loadNear(center: LatLng, zoom: number): void;
  /** Removes the models from the map. */
  remove(): void;
}

/**
 * Adds the landmark models to the map. three.js is downloaded only when this
 * runs, and each model (several MB) only once the map is zoomed in near it,
 * so phones don't fetch models they never look at.
 */
export function addLandmarkModels(
  map: unknown,
  OverlayView: WebGLOverlayViewClass,
  landmarks: Landmark[]
): LandmarkModels {
  let removed = false;
  let overlay: GoogleWebGLOverlayView | null = null;
  let loadModel: ((landmark: Landmark) => void) | null = null;
  let lastView: { center: LatLng; zoom: number } | null = null;
  const requested = new Set<string>();

  const loadNear = (center: LatLng, zoom: number) => {
    lastView = { center, zoom };
    if (!loadModel || zoom < LOAD_MIN_ZOOM) return;
    for (const landmark of landmarks) {
      if (requested.has(landmark.id)) continue;
      if (distanceKm(center, landmark.position) > LOAD_RADIUS_KM) continue;
      requested.add(landmark.id);
      loadModel(landmark);
    }
  };

  (async () => {
    const [THREE, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("three"),
      import("three/addons/loaders/GLTFLoader.js"),
      // Hi3D's preview GLBs (and optimised ones) use meshopt compression.
      import("three/addons/libs/meshopt_decoder.module.js"),
    ]);
    if (removed) return;

    // Scene units are metres around APU: x east, y north, z up.
    const scene = new THREE.Scene();
    // Its projection is replaced with the map's camera on every frame.
    const camera = new THREE.PerspectiveCamera();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a96a8, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2.5);
    sun.position.set(0.6, -1, 1.6); // high, from the south-east
    scene.add(sun);

    let renderer: InstanceType<typeof THREE.WebGLRenderer> | null = null;
    const view = new OverlayView();
    overlay = view;

    view.onAdd = () => {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      loadModel = (landmark) =>
        loader.load(
          landmark.modelUrl,
          (gltf) => {
            if (removed) return;
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            // Centre the model over its position, base at y = 0 (glTF is y-up).
            model.position.set(-center.x, -box.min.y, -center.z);

            const fit = new THREE.Group();
            fit.add(model);
            // Long side → lengthM; short side and height → widthM / heightM if
            // given (fits the real footprint), otherwise keep the proportions.
            const xLong = size.x >= size.z;
            const long = xLong ? size.x : size.z;
            const short = xLong ? size.z : size.x;
            const sLong = landmark.lengthM / long;
            const sShort = landmark.widthM ? landmark.widthM / short : sLong;
            const sUp = landmark.heightM ? landmark.heightM / size.y : sLong;
            fit.scale.set(xLong ? sLong : sShort, sUp, xLong ? sShort : sLong);
            // With the stand-up turn below, a glTF model faces south when this
            // is 0, so turn it to face headingDeg.
            fit.rotation.y = THREE.MathUtils.degToRad(180 - landmark.headingDeg);

            const placed = new THREE.Group();
            placed.add(fit);
            placed.rotation.x = Math.PI / 2; // stand the y-up model up in the z-up map
            const [east, north] = toMeters(landmark.position);
            placed.position.set(east, north, landmark.altitudeM);
            scene.add(placed);
            view.requestRedraw();
          },
          undefined,
          (err) => {
            requested.delete(landmark.id); // try again next time the map stops
            console.warn(`PaoLa: couldn't load the ${landmark.name} model`, err);
          }
        );
      if (lastView) loadNear(lastView.center, lastView.zoom);
    };

    view.onContextRestored = ({ gl }) => {
      renderer = new THREE.WebGLRenderer({
        canvas: gl.canvas,
        context: gl,
        ...(gl.getContextAttributes() ?? {}),
      });
      renderer.autoClear = false; // draw on top of the map, don't wipe it
    };

    view.onDraw = ({ transformer }) => {
      if (!renderer) return;
      const matrix = transformer.fromLatLngAltitude({ ...APU_CENTER, altitude: 0 });
      camera.projectionMatrix = new THREE.Matrix4().fromArray(matrix);
      renderer.render(scene, camera);
      renderer.resetState(); // hand the WebGL state back to the map
    };

    view.onContextLost = () => {
      renderer?.dispose();
      renderer = null;
    };

    view.onRemove = () => {
      scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.geometry.dispose();
        for (const material of [obj.material].flat()) {
          for (const value of Object.values(material)) {
            if (value instanceof THREE.Texture) value.dispose();
          }
          material.dispose();
        }
      });
      renderer?.dispose();
      renderer = null;
    };

    view.setMap(map);
  })().catch((err) => console.warn("PaoLa: 3D landmarks couldn't start", err));

  return {
    loadNear,
    remove: () => {
      removed = true;
      loadModel = null;
      overlay?.setMap(null);
    },
  };
}
