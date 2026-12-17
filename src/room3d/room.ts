import * as T from "three";
import { speakerBeatPhase, speakerPulseEnvelope } from "../dj/speakerPulse";
import { buildArchitecture, buildCity, speakers } from "./architecture";
import { Pressings, makeShelves } from "./library";
import { lights } from "./lighting";
import { makeSigns } from "./signs";
import { makeBooth } from "./booth";
import { viewpoints } from "./camera";
import type { RoomRenderer } from "./state";
import "./room.css";

export async function mountRoom(
  host: HTMLElement,
  fallback: (error: unknown) => void,
  assets?: { model: string; room: string },
): Promise<RoomRenderer> {
  const gl = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance", alpha: false });
  const el = gl.domElement,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 16 / 9, 0.06, 88);
  scene.background = new T.Color(0x0b0813);
  gl.shadowMap.enabled = !matchMedia("(pointer: coarse)").matches;
  gl.shadowMap.type = T.PCFShadowMap;
  el.dataset.room = "3d";
  el.setAttribute(
    "aria-label",
    "PocketDJ in 3D. Drag to orbit, scroll or pinch to zoom. Double click to reset.",
  );
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const life = new AbortController();
  const art = new Pressings(),
    shade = document.createElement("div");
  shade.className = "pdj-shade";
  const { plaster } = buildArchitecture(scene);
  const city = buildCity(scene),
    monitors = speakers(scene),
    signs = makeSigns(scene),
    lighting = lights(scene, plaster);
  const [rack, booth] = await Promise.all([
    makeShelves(scene, art, assets?.room),
    makeBooth(scene, art, assets?.model),
  ]).catch((error) => {
    gl.dispose();
    art.dispose();
    throw error;
  });
  const control = viewpoints(camera, el, host, life.signal);
  let prev = 0,
    w = 0,
    h = 0,
    lastTrim = 0,
    live = true,
    rendered = false;
  el.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      fallback(new Error("WebGL context lost"));
    },
    { signal: life.signal },
  );
  return {
    render(f) {
      if (!live || document.hidden) return;
      const elapsed = prev ? Math.max(0, f.time - prev) : 1 / 30;
      if (elapsed < 1 / 31 && rendered) return;
      const width = host.clientWidth,
        height = host.clientHeight;
      if (!width || !height) return;
      if (w !== width || h !== height) {
        w = width;
        h = height;
        gl.setPixelRatio(Math.min(1.6, window.devicePixelRatio || 1, Math.sqrt(2350000 / (w * h))));
        gl.setSize(w, h, false);
      }
      prev = f.time;
      const dt = Math.min(0.33, elapsed);
      const reduced = still.matches;
      const pulse = f.timing && !reduced ? speakerPulseEnvelope(speakerBeatPhase(f.timing)) : 0;
      control.update(dt, w / h, reduced, f.track.source === "demo");
      city(reduced ? 0 : f.time, f.winter, f.twinkle && !reduced);
      monitors(pulse, f.speakerPulse, f.speakerScale);
      rack.update(f);
      booth(f, dt, pulse, reduced);
      signs(f, reduced);
      lighting(f, dt, pulse, reduced);
      if (f.time - lastTrim > 6) {
        art.trim(f.time);
        lastTrim = f.time;
      }
      gl.render(scene, camera);
      if (!rendered) {
        host.prepend(el, shade);
        document.documentElement.classList.add("pdj3d");
        rendered = true;
      }
    },
    dispose() {
      live = false;
      life.abort();
      control.dispose();
      el.remove();
      shade.remove();
      document.documentElement.classList.remove("pdj3d", "pdj-clean");
      rack.dispose();
      art.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
          o.geometry.dispose();
          for (const material of [o.material].flat()) {
            material.map?.dispose();
            material.dispose();
          }
          if (o instanceof T.InstancedMesh) o.dispose();
          if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
        }
      });
      gl.dispose();
    },
  };
}
