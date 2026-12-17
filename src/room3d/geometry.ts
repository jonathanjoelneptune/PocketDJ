import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const TAU = Math.PI * 2;
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function smooth(t: number) {
  const f = clamp(t);
  return f * f * (3 - 2 * f);
}
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
export function texture(source: HTMLCanvasElement | HTMLImageElement, repeat = false) {
  const tex = new T.Texture(source);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
export function dynamicMap(ctx: CanvasRenderingContext2D) {
  const t = texture(ctx.canvas);
  t.generateMipmaps = false;
  t.minFilter = T.LinearFilter;
  return t;
}
export function basic(c: T.ColorRepresentation, map: T.Texture | null = null) {
  return new T.MeshBasicMaterial({ color: c, map });
}
export function surface(c: T.ColorRepresentation, map: T.Texture | null = null) {
  return new T.MeshLambertMaterial({ color: c, map });
}
export function attach<P extends T.Object3D>(parent: T.Object3D, child: P, x = 0, y = 0, z = 0) {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}
export function group(p: T.Object3D, name: string, x = 0, y = 0, z = 0) {
  const g = attach(p, new T.Group(), x, y, z);
  g.name = name;
  return g;
}
export function block(
  p: T.Object3D,
  m: T.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0,
) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d);
  return attach(p, new T.Mesh(geo, m), x, y, z);
}
export function plane<M extends T.Material>(
  p: T.Object3D,
  m: M,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  return attach(p, new T.Mesh(new T.PlaneGeometry(w, h), m), x, y, z);
}
export function cylinder(
  p: T.Object3D,
  m: T.Material,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  front = false,
  top = r,
  n = 40,
) {
  const o = attach(p, new T.Mesh(new T.CylinderGeometry(top, r, h, n), m), x, y, z);
  if (front) o.rotation.x = Math.PI / 2;
  return o;
}
export function ring(p: T.Object3D, m: T.Material, r: number, t: number, x: number, y: number, z: number) {
  return attach(p, new T.Mesh(new T.TorusGeometry(r, t, 8, 56), m), x, y, z);
}
export function cable(p: T.Object3D, points: T.Vector3[], r: number, m: T.Material) {
  return attach(
    p,
    new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), Math.max(10, points.length * 3), r, 6, false),
      m,
    ),
  );
}
export function radial(stops: [number, string][]) {
  const c = canvas(128, 128),
    grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, color] of stops) grad.addColorStop(t, color);
  c.fillStyle = grad;
  c.fillRect(0, 0, 128, 128);
  return texture(c.canvas);
}
const glowMap = radial([
  [0, "#fff"],
  [0.11, "#ffffffac"],
  [0.32, "#ffffff4d"],
  [0.68, "#ffffff10"],
  [1, "#ffffff00"],
]);
const shadeMap = radial([
  [0, "#fff"],
  [0.54, "#ffffffda"],
  [0.82, "#ffffff5a"],
  [1, "#ffffff00"],
]);
export function glow(
  p: T.Object3D,
  color: T.ColorRepresentation,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  a = 0.6,
) {
  const m = new T.SpriteMaterial({
    map: glowMap,
    color,
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: a,
    depthWrite: false,
  });
  const o = attach(p, new T.Sprite(m), x, y, z);
  o.scale.set(w, h, 1);
  return o;
}
// Fix glows to flat surfaces. Billboards intersect the wall on oblique views.
export function halo(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color = 0xffffff,
  opacity = 0.65,
) {
  const m = new T.MeshBasicMaterial({
    map: glowMap,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  return plane(p, m, w, h, x, y, z);
}
export function pool(
  p: T.Object3D,
  x: number,
  z: number,
  w: number,
  h: number,
  a = 0.75,
  color?: T.ColorRepresentation,
  y = 0.026,
) {
  const m = new T.MeshBasicMaterial({
    map: color ? glowMap : shadeMap,
    color: color ?? 0x090412,
    transparent: true,
    opacity: a,
    depthWrite: false,
    blending: color ? T.AdditiveBlending : T.NormalBlending,
  });
  const o = plane(p, m, w, h, x, y, z);
  o.rotation.x = -Math.PI / 2;
  return o;
}
export function timber(floor = false) {
  const c = canvas(1024, 512),
    random = rng(413);
  for (let j = 0; j < 16; j++) {
    const y = j * 32;
    c.fillStyle = "hsl(" + (19 + random() * 6) + " 49% " + (28 + random() * 8) + "%)";
    c.fillRect(0, y, 1024, 32);
    for (let i = 0; i < 80; i++) {
      c.lineWidth = 0.2 + random() * 1.5;
      c.strokeStyle = random() > 0.36 ? "rgba(26,9,10,.126)" : "rgba(255,182,89,.103)";
      const left = random() * 1140 - 120,
        py = y + random() * 32;
      c.beginPath();
      c.moveTo(left, py);
      c.quadraticCurveTo(left + 80, py + random() * 4 - 2, left + 30 + 280 * random(), py);
      c.stroke();
    }
    if (floor) {
      c.fillStyle = "#280e0cc7";
      c.fillRect(0, y, 1024, 1.4);
      c.fillRect(Math.floor(random() * 1010), y, 1.6, 32);
      c.fillStyle = "#ffe0b138";
      c.fillRect(0, y + 1.6, 1024, 1);
    }
  }
  return texture(c.canvas, true);
}
// One instanced draw per finish, including the many individual records and hardware.
type Instance = [T.Matrix4, T.Color];
const cube = new T.BoxGeometry(1, 1, 1);
export class Batch {
  private bins = new Map<T.Material, Instance[]>();
  readonly paint = surface(0xffffff);
  readonly oak = surface(0xffffff, timber());
  readonly unlit = basic(0xffffff);
  constructor(private parent: T.Object3D) {}
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: T.ColorRepresentation,
    mat: T.Material = this.paint,
    turn = 0,
    tilt = 0,
  ) {
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(0, turn, tilt)),
      new T.Vector3(w, h, d),
    );
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat)!.push([matrix, new T.Color(tint)]);
  }
  finish() {
    for (const [mat, items] of this.bins) {
      const o = new T.InstancedMesh(cube, mat, items.length);
      items.forEach(([transform, color], i) => {
        o.setMatrixAt(i, transform);
        o.setColorAt(i, color);
      });
      o.computeBoundingSphere();
      this.parent.add(o);
    }
    this.bins.clear();
  }
}
