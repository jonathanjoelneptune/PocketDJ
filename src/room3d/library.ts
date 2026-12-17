import * as T from "three";
import { Batch, basic, block, canvas, group, plane, smooth, surface, texture } from "./geometry";
import type { RoomFrame } from "./state";

// A single GPU texture serves every occurrence of an album in the room.
// Keep the shared network/decode cache in main, and evict unused GPU copies.
export class Pressings {
  private entries = new Map<string, { map: T.Texture | null; last: number }>();
  private fallback = new T.Texture();
  private alive = true;
  constructor() {
    const c = canvas(128, 128);
    c.fillStyle = "#101121";
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = "#d7a665";
    c.lineWidth = 1.6;
    for (const r of [12, 35, 38, 44, 54]) {
      c.beginPath();
      c.arc(64, 64, r, 0, 2 * Math.PI);
      c.stroke();
    }
    this.fallback = texture(c.canvas);
  }
  get blank() {
    return this.fallback;
  }
  fetch(url: string | null | undefined, f: RoomFrame) {
    if (!url) return null;
    const ready = this.entries.get(url);
    if (ready) {
      ready.last = f.time;
      return ready.map;
    }
    const item: { map: T.Texture | null; last: number } = { map: null, last: f.time };
    this.entries.set(url, item);
    f.image(url)
      .then((img) => {
        if (
          !this.alive ||
          this.entries.get(url) !== item ||
          !img ||
          img.src !== new URL(url, document.baseURI).href
        )
          return;
        const c = canvas(512, 512);
        c.drawImage(img, 0, 0, 512, 512);
        item.map = texture(c.canvas);
      })
      .catch(() => {
        /* The room sleeve remains available if art is missing. */
      });
    return null;
  }
  trim(now: number) {
    for (const [url, item] of this.entries)
      if (now - item.last > 25) {
        item.map?.dispose();
        this.entries.delete(url);
      }
  }
  dispose() {
    this.alive = false;
    this.fallback.dispose();
    this.trim(Infinity);
  }
}

// The five rows on each side match PocketDJ's original slot numbers, including
// the cropped column beside the camera. The two inner bottom bays hold spines.
export const slots = [
  [
    [53, 1, 2, 3, 4, 5],
    [54, 11, 12, 13, 14, 15],
    [55, 17, 18, 19, 20, 21],
    [57, 22, 23, 24, 25, 26],
    [58, 27, 28, 29],
  ],
  [
    [59, 30, 31, 32, 33, 34],
    [60, 35, 36, 37, 38, 39],
    [61, 40, 41, 42, 43, 44],
    [62, 45, 46, 47, 48, 49],
    [63, 50, 51, 52],
  ],
];

// Recover the illustrated jackets from the original room for offline viewing.
// Only the cover print is sampled. Geometry, frames and perspective are 3D.
function print(img: HTMLImageElement, side: number, row: number, col: number) {
  const edges = [48, 154, 237, 304, 361, 406, 447];
  const near = [49, 208, 355, 494, 629, 748],
    far = [294, 361, 434, 506, 579, 626];
  const c = canvas(192, 192),
    kx = img.naturalWidth / 1600,
    ky = img.naturalHeight / 1066;
  for (let dx = 0; dx < 192; dx++) {
    const u = (side < 0 ? dx : 191 - dx) / 191;
    const x = edges[col] + 4 + u * (edges[col + 1] - edges[col] - 8);
    const y = (r: number) => near[r] + ((far[r] - near[r]) * (x - 48)) / 399;
    c.drawImage(
      img,
      (side < 0 ? x : 1610 - x) * kx,
      (y(row) + 7) * ky,
      1,
      (y(row + 1) - y(row) - 15) * ky,
      dx,
      0,
      1,
      192,
    );
  }
  return texture(c.canvas);
}

export async function makeShelves(
  scene: T.Scene,
  art: Pressings,
  room = "./assets/room/pocket-dj-room-offline-v1.png",
) {
  const img = new Image();
  img.src = room;
  await img.decode().catch(() => {});
  const p = group(scene, "Record library"),
    b = new Batch(p);
  const items = slots.flatMap((rows, i) =>
    rows.flatMap((ids, r) =>
      ids.map((id, j) => {
        const s = i ? 1 : -1,
          z = 3.6 - (j + 0.5) * 2.45,
          y = 1.79 + (4 - r + 0.5) * 2.126;
        b.box(s * 11.879, y, z, 0.191, 1.951, 2.351, 0x211721);
        b.box(s * 11.778, y, z, 0.026, 1.908, 2.302, 0x9c6c47);
        const original = img.naturalWidth ? print(img, s, r, j) : art.blank;
        const mat = basic(0xffffff, original);
        const face = plane(p, mat, 2.264, 1.864, s * 11.75, y, z);
        face.name = "Sleeve " + id;
        face.rotation.y = (-s * Math.PI) / 2;
        return { face, mat, original, s, id, at: -10, next: original };
      }),
    ),
  );
  b.finish();
  const order = [
    13,
    37,
    19,
    42,
    18,
    41,
    12,
    36,
    ...items.map((x) => x.id).filter((k) => ![13, 37, 19, 42, 18, 41, 12, 36].includes(k)),
  ];
  const archive = new Map<number, string>();
  let cursor = 0,
    lastTrack = "",
    lastCover = "";
  return {
    update(f: RoomFrame) {
      const current = f.track.albumArtUrl;
      if (f.track.trackId && f.track.trackId !== lastTrack) {
        if (lastCover && current !== lastCover && ![...archive.values()].includes(lastCover)) {
          archive.set(order[cursor++ % order.length], lastCover);
        }
        lastTrack = f.track.trackId;
        lastCover = current || "";
      }
      if (current) lastCover = current;
      for (const item of items) {
        const { id, face, s, mat, original } = item;
        const assigned = f.albumSlots.get(id)?.imageUrl;
        const url = f.showWall
          ? archive.get(id) || (assigned && !assigned.startsWith("data:image/svg") ? assigned : "")
          : "";
        const desired = art.fetch(url, f) || original;
        if (item.next !== desired) {
          item.next = desired;
          item.at = f.time;
        }
        const t = smooth((f.time - item.at) / 0.79);
        if (t >= 0.5) mat.map = item.next;
        const lift = Math.sin(t * Math.PI);
        face.position.x = s * (11.75 - 0.36 * lift);
        face.rotation.y = -s * (Math.PI / 2 + 0.24 * lift);
        face.scale.x = 1 - 0.28 * lift;
        const c = mat.map === original ? 1.08 : 1 - 0.23 * f.warm;
        mat.color.setRGB(c, c * (1 - 0.18 * f.warm), c * (1 - 0.29 * f.warm)).multiplyScalar(1 - 0.48 * lift);
      }
    },
    dispose() {
      items.forEach((item) => item.original.dispose());
    },
  };
}

export function jacket(
  p: T.Object3D,
  name: string,
  x: number,
  y: number,
  z: number,
  size: number,
  art: Pressings,
) {
  const mesh = group(p, name, x, y, z),
    mat = basic(0xfff1de, art.blank);
  block(mesh, surface(0x291e2a), 1, 1, 0.045, 0, 0, 0, 0.013);
  plane(mesh, mat, 0.982, 0.982, 0, 0, 0.024);
  plane(mesh, mat, 0.982, 0.982, 0, 0, -0.024).rotation.y = Math.PI;
  mesh.scale.setScalar(size);
  return { mesh, mat };
}

export function plaque(p: T.Object3D, title: string, x: number, y: number, z: number, w: number) {
  const c = canvas(512, 96);
  c.fillStyle = "#1d1215";
  c.fillRect(0, 0, 512, 96);
  c.fillStyle = "#ffcf80";
  c.font = "bold 60px monospace";
  c.textAlign = "center";
  c.shadowBlur = 10;
  c.shadowColor = "#ee7722";
  c.fillText(title, 256, 69, 470);
  block(p, surface(0xb27943), w + 0.042, w * 0.207, 0.063, x, y, z, 0.012);
  plane(p, basic(0xffffff, texture(c.canvas)), w, w * 0.1875, x, y, z + 0.034);
}
