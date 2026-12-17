import * as T from "three";
import { getParty3D, setPartyMode } from "../partyMode";

const angles = [
  { name: "Room", eye: [0, 4.02, 15.8], at: [0, 4.02, 0], fov: 53.64 },
  { name: "Booth", eye: [-2.57, 4.45, 7.99], at: [0, 3.456, 0.58], fov: 42 },
  { name: "Decks", eye: [2.47, 6.41, 6.45], at: [0, 2.994, 0.88], fov: 41.5 },
  { name: "Left wall", eye: [3.03, 6.99, -3.62], at: [-11.65, 6.96, -3.795], fov: 49 },
  { name: "Right wall", eye: [-3.03, 6.99, -3.62], at: [11.65, 6.96, -3.795], fov: 49 },
  { name: "Window", eye: [-1.06, 6.68, -1.441], at: [-0.16, 6.35, -11.08], fov: 72 },
];
const modes = ["off", "auto", "concert", "disco", "lasers", "haze"] as const;
const icon = (d: string) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="' +
  d +
  '"/></svg>';

export function viewpoints(
  camera: T.PerspectiveCamera,
  el: HTMLCanvasElement,
  host: HTMLElement,
  signal: AbortSignal,
) {
  const hud = document.createElement("nav");
  hud.className = "pdj-views";
  hud.setAttribute("aria-label", "3D room views");
  hud.innerHTML =
    '<button data-home title="Reset view (R)" aria-label="Reset camera">' +
    icon("M4 10 12 3 20 10V21H15V14H9V21H4Z") +
    "</button>" +
    '<button data-view title="Change camera (C). Drag to orbit and scroll or pinch to zoom.">' +
    icon("M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13") +
    "<span>Room</span>" +
    icon("m10 7 5 5-5 5") +
    "</button>" +
    '<button data-lights title="Change party lighting (L)">' +
    icon("M8 16C8 13 5 13 5 9A7 7 0 1 1 19 9C19 13 16 13 16 16ZM9 20H15M11 23H13") +
    "<span>Off</span></button>" +
    '<a data-pixel title="See the original pixel room">Pixel</a><small>Silent demo</small>';
  const pixel = new URL(location.href);
  pixel.searchParams.set("scene", "pixel");
  for (const param of ["code", "state", "view", "demo"]) pixel.searchParams.delete(param);
  hud.querySelector("a")!.href = pixel.toString();
  const view = hud.querySelector("[data-view] span")!,
    mode = hud.querySelector("[data-lights] span")!;
  host.append(hud);
  const target = new T.Vector3(),
    eye = new T.Vector3(),
    focus = new T.Vector3();
  const orbit = new T.Spherical(),
    offset = new T.Vector3();
  let idx = 0,
    fov = 53.64,
    zoom = 1,
    dirty = true;
  const choose = (i: number) => {
    idx = (i + angles.length) % angles.length;
    const preset = angles[idx];
    target.fromArray(preset.at);
    eye.fromArray(preset.eye);
    orbit.setFromVector3(offset.subVectors(eye, target));
    fov = preset.fov;
    zoom = 1;
    view.textContent = preset.name;
  };
  let taps = 0,
    lastTap = -1,
    down = new T.Vector2();
  el.addEventListener("pointerdown", (e) => down.set(e.clientX, e.clientY), { signal });
  el.addEventListener(
    "pointerup",
    (e) => {
      if (down.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 10 || idx !== 0) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      if (Math.abs(Math.abs(x - 0.5) - 0.19) > 0.039 || y < 0.36 || y > 0.54) return;
      const t = performance.now();
      taps = t - lastTap < 450 ? taps + 1 : 1;
      lastTap = t;
      if (taps === 3) {
        setPartyMode(getParty3D().mode === "off" ? "auto" : "off");
        taps = 0;
      }
    },
    { signal },
  );
  const requested = new URLSearchParams(location.search).get("view")?.toLowerCase();
  choose(
    Math.max(
      0,
      angles.findIndex((a) => a.name.toLowerCase() === requested),
    ),
  );
  function nextMode() {
    setPartyMode(modes[(modes.indexOf(getParty3D().mode) + 1) % modes.length]);
  }
  hud.querySelector("[data-home]")!.addEventListener("click", () => choose(0), { signal });
  hud.querySelector("[data-view]")!.addEventListener("click", () => choose(idx + 1), { signal });
  hud.querySelector("[data-lights]")!.addEventListener("click", nextMode, { signal });
  const pointers = new Map<number, T.Vector2>();
  const span = () => {
    const [a, b] = pointers.values();
    return a.distanceTo(b);
  };
  const scale = (amount: number) => {
    zoom = T.MathUtils.clamp(zoom * amount, 0.87, 3.65);
  };
  el.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    },
    { signal },
  );
  el.addEventListener(
    "pointermove",
    (e) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      if (pointers.size === 2) {
        const prev = span();
        last.set(e.clientX, e.clientY);
        scale(span() / Math.max(1, prev));
        return;
      }
      const speed = 2.49 / Math.max(el.clientHeight, 480) / zoom;
      orbit.theta -= (e.clientX - last.x) * speed;
      orbit.phi = T.MathUtils.clamp(orbit.phi - (e.clientY - last.y) * speed, 0.453, 1.96);
      last.set(e.clientX, e.clientY);
      offset.setFromSpherical(orbit);
      eye.copy(target).add(offset);
      eye.x = T.MathUtils.clamp(eye.x, -9.6, 9.6);
      eye.y = T.MathUtils.clamp(eye.y, 0.94, 11.86);
      eye.z = T.MathUtils.clamp(eye.z, -9.65, 16.3);
      if (eye.distanceToSquared(target) < 5.4) eye.add(offset.setLength(2.4));
      view.textContent = "Orbit";
    },
    { signal },
  );
  el.addEventListener("lostpointercapture", (e) => pointers.delete(e.pointerId), { signal });
  el.addEventListener("dblclick", () => choose(0), { signal });
  el.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      scale(Math.exp(-e.deltaY * 0.0012));
    },
    { signal, passive: false },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        (e.target as Element)?.closest?.("input,textarea,select,[contenteditable=true]")
      )
        return;
      switch (e.key.toLowerCase()) {
        case "c":
          choose(idx + (e.shiftKey ? -1 : 1));
          break;
        case "r":
          choose(0);
          break;
        case "l":
          nextMode();
          break;
        case "h":
          document.documentElement.classList.toggle("pdj-clean");
          break;
      }
    },
    { signal },
  );
  return {
    update(dt: number, aspect: number, still: boolean, demo: boolean) {
      const val = getParty3D().mode;
      if (mode.textContent !== val) mode.textContent = val;
      if (hud.classList.contains("with-demo") !== demo) hud.classList.toggle("with-demo", demo);
      const mix = dirty || still ? 1 : 1 - Math.exp(-dt * 8.15);
      camera.position.lerp(eye, mix);
      focus.lerp(target, mix);
      camera.lookAt(focus);

      const base = idx === 0 ? 1.77778 : 1.425;
      const fit = Math.min(idx === 0 ? 1.452 : 1.55, base / aspect);
      const wanted = T.MathUtils.clamp(
        T.MathUtils.radToDeg(2 * Math.atan((Math.tan(T.MathUtils.degToRad(fov * 0.5)) * fit) / zoom)),
        11,
        84,
      );
      camera.fov += (wanted - camera.fov) * mix;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      dirty = false;
    },
    dispose() {
      hud.remove();
    },
  };
}
