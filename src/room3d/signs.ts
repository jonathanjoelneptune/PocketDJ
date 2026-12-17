import * as T from "three";
import {
  Batch,
  TAU,
  attach,
  basic,
  block,
  cable,
  canvas,
  clamp,
  cylinder,
  dynamicMap,
  glow,
  group,
  plane,
  ring,
  smooth,
  surface,
} from "./geometry";
import type { RoomFrame } from "./state";

function marquee(scene: T.Scene) {
  const p = group(scene, "Marquee", 0, 10.578, -10.84),
    b = new Batch(p);
  b.box(0, 0, 0, 21.94, 2.417, 0.42, 0x21121a);
  b.box(0, 0, 0.2, 21.783, 2.305, 0.118, 0xf5c38b, b.oak);
  b.box(0, 0, 0.258, 21.58, 2.146, 0.089, 0x100b10, b.unlit);
  for (const s of [-1, 1]) {
    for (const y of [-0.546, 0, 0.546]) {
      b.box(s * 10.19, y, 0.336, 0.27, 0.225, 0.083, 0xffdb64, b.unlit);
      glow(p, 0xffb321, s * 10.19, y, 0.41, 1.31, 1.14, 0.91);
    }
    const a = glow(p, 0xf88023, s * 9.953, 0.13, -0.08, 4.6, 4, 0.34);
    a.renderOrder = -1;
  }
  b.finish();
  const c = canvas(2048, 212),
    tex = dynamicMap(c);
  plane(p, basic(0xffffff, tex), 19.333, 2, 0, 0, 0.31);
  type Lines = RoomFrame["marquee"];
  let current: Lines | undefined,
    old: Lines | undefined,
    changed = -10,
    key = "",
    last = "";
  function print(msg: Lines, x: number, age: number, still: boolean) {
    const album = !!msg.albumLine;
    function line(text: string, y: number, offset: number, color: string, size: number) {
      c.font = "bold " + size + "px 'Courier New',monospace";
      const w = c.measureText(text).width;
      const scroll = Math.max(0, w - 1908);
      const q = still
        ? 0
        : smooth((1 - Math.cos((Math.max(0, age - 1.6) * Math.PI) / Math.max(3, scroll / 204))) * 0.5);
      const tx = 1024 + x + offset + scroll * (0.5 - q);
      c.fillStyle = color;
      c.shadowColor = "#ff8310";
      c.shadowBlur = 14;
      c.fillText(text, tx, y, still ? 1920 : 4000);
      c.shadowBlur = 4;
      c.fillText(text, tx, y, still ? 1920 : 4000);
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    line(msg.title, 63, 0, "#ffbe61", 59);
    const page = Math.floor(age / 7) % 2;
    const shift = album && !still ? smooth(((age % 7) - 6.28) / 0.72) : 0;
    line(album && page ? msg.albumLine : msg.artist, 151, -shift * 2056, "#fff0bd", 54);
    if (shift) line(page ? msg.artist : msg.albumLine, 151, (1 - shift) * 2056, "#fff0bd", 54);
  }
  return (f: RoomFrame, still: boolean) => {
    const newKey = f.track.trackId || f.marquee.title;
    if (newKey !== key) {
      old = current;
      key = newKey;
      changed = f.time;
    }
    current = f.marquee;
    const age = f.time - changed;
    const motion =
      !still &&
      ((!!old && age < 1.17) ||
        age % 7 > 6.28 ||
        Math.max(current.title.length, current.artist.length, current.albumLine.length) > 52);
    const hash = [
      current.title,
      current.artist,
      current.albumLine,
      Math.floor(age / 7) % 2,
      motion ? Math.round(f.time * 30) : 0,
    ].join("|");
    if (hash === last) return;
    last = hash;
    c.shadowBlur = 0;
    c.fillStyle = "#09070e";
    c.fillRect(0, 0, 2048, 212);
    const k = still || !old ? 1 : smooth(age / 1.165);
    if (k < 1 && old) print(old, -2070 * k, 0, still);
    print(current, 2070 * (1 - k), age, still);
    c.shadowBlur = 0;
    c.fillStyle = "#00000032";
    for (let i = 0; i < 212; i += 5) c.fillRect(0, i, 2048, 1);
    tex.needsUpdate = true;
  };
}

function lyricProjector(scene: T.Scene) {
  const c = canvas(1792, 408),
    tex = dynamicMap(c);
  const m = basic(0xffffff, tex);
  m.transparent = true;
  m.depthWrite = false;
  const screen = plane(scene, m, 17.22, 5.97, 0, 12.524, -4.76);
  screen.rotation.x = Math.PI / 2;
  screen.name = "Ceiling lyric imprint";
  let before = "",
    line = "",
    at = -10,
    drawn = "";
  function draw(str: string, alpha: number) {
    if (!str || alpha <= 0) return;
    const words = str.split(/\s+/);
    const parts = [""];
    c.font = "900 99px 'Trebuchet MS',Arial,sans-serif";
    for (const word of words) {
      const i = parts.length - 1;
      if (c.measureText(parts[i] + " " + word).width > 1510 && i === 0) parts.push(word);
      else parts[i] = (parts[i] + " " + word).trim();
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.save();
    c.scale(1, 1.46);
    c.globalAlpha = alpha;
    parts.forEach((text, i) => {
      const y = 144 + (i - (parts.length - 1) * 0.5) * 103;
      c.shadowBlur = 9;
      c.shadowColor = "#19091999";
      c.fillStyle = "#180e1bb0";
      c.fillText(text, 896, y, 1600);
      c.shadowBlur = 0;
      c.fillStyle = "#12081497";
      c.fillText(text, 896, y - 1.4, 1600);
    });
    c.restore();
  }
  return (f: RoomFrame, reduced: boolean) => {
    const next = f.lyricEnabled && f.track.isPlaying ? f.activeLine.trim() : "";
    if (line !== next) {
      before = line;
      line = next;
      at = f.time;
    }
    const k = reduced ? 1 : smooth((f.time - at) / 0.527),
      hash = line + "|" + k.toFixed(2);
    if (drawn === hash) return;
    drawn = hash;
    screen.visible = !!line || k < 1;
    c.clearRect(0, 0, 1792, 408);
    draw(before, 1 - smooth(k * 2));
    draw(line, smooth(k * 2 - 1));
    tex.needsUpdate = true;
  };
}

function bulbs(scene: T.Scene) {
  const p = group(scene, "Festoon cable and bulbs");
  const bulb = new T.SphereGeometry(0.119, 12, 10),
    cord = surface(0x16131b);
  const lamps: { light: T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>; halo: T.Sprite }[] = [];
  let signature = "",
    wire: T.Mesh | undefined;
  return (f: RoomFrame, still: boolean) => {
    const { strings, winter } = f;
    p.visible = strings.enabled;
    if (!p.visible) return;
    const items = strings.points;
    const id = items.map((it) => it.x + "/" + it.y).join(" ");
    if (signature !== id) {
      if (wire) {
        p.remove(wire);
        wire.geometry.dispose();
        wire = undefined;
      }
      while (lamps.length > items.length) {
        const l = lamps.pop()!;
        p.remove(l.light, l.halo);
        l.light.material.dispose();
        l.halo.material.dispose();
      }
      const path = items.map(({ x, y }, i) => {
        const v = new T.Vector3((x / 1764 - 0.5) * 47.185, 4.02 + (0.5 - y / 992) * 26.54, -10.54);
        if (!lamps[i])
          lamps.push({
            light: attach(p, new T.Mesh(bulb, basic(0xffcc88))),
            halo: glow(p, 0xff901f, 0, 0, 0, 1.72),
          });
        const l = lamps[i];
        l.light.position.copy(v);
        l.halo.position.copy(v);
        l.halo.position.z += 0.115;
        return v.add(new T.Vector3(0, 0.104, -0.055));
      });
      if (path.length > 1) wire = cable(p, path, 0.024, cord);
      signature = id;
    }
    lamps.forEach(({ light, halo }, i) => {
      const spec = items[i],
        size = spec.size / 14;
      const wave = still
        ? 0
        : Math.sin(f.time * 2.34 + spec.phase + (winter ? Math.PI * i : i * 0.464)) * strings.pulse +
          0.124 * strings.flicker * Math.sin(6.738 * f.time + spec.phase * 49);
      const strength = spec.intensity * (0.875 + wave * 0.655);
      const color = winter ? (i % 2 ? 0x24ff7a : 0xff3120) : 0xffab47;
      light.material.color
        .setHex(color)
        .multiplyScalar(strength)
        .lerp(new T.Color(0xfff0cc), winter ? 0.14 : 0.57);
      light.scale.setScalar(size * (0.88 + 0.12 * strength));
      halo.material.color.setHex(color);
      halo.material.opacity = clamp(strength * strings.glow * 1.17);
      halo.scale.setScalar(1.69 * size * (0.84 + 0.26 * strength));
    });
  };
}

function clock(scene: T.Scene) {
  const p = group(scene, "Vinyl clock", -6.125, 5.484, -10.826);
  cylinder(p, surface(0x171421), 1.024, 0.12, 0, 0, 0, true);
  for (const r of [0.44, 0.61, 0.654, 0.74, 0.812, 0.987]) ring(p, surface(0x625060), r, 0.012, 0, 0, 0.064);
  cylinder(p, basic(0xa04327), 0.356, 0.026, 0, 0, 0.071, true);
  const ivory = basic(0xffe6bc);
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12;
    block(p, ivory, 0.042, 0.127, 0.02, Math.sin(a) * 0.879, Math.cos(a) * 0.879, 0.084).rotation.z = -a;
  }
  const arms = [0.53, 0.81, 0.905].map((r, i) => {
    const pivot = group(p, "Hand " + i, 0, 0, 0.105 + i * 0.028);
    block(p, i === 2 ? basic(0xff5b26) : ivory, 0.067 - 0.02 * i, r, 0.021, 0, r * 0.416, 0);
    return pivot;
  });
  return (f: RoomFrame) => {
    p.visible = f.clock;
    if (!p.visible) return;
    const t = new Date();
    arms[0].rotation.z = (-TAU * (t.getHours() + t.getMinutes() / 60)) / 12;
    arms[1].rotation.z = (-TAU * t.getMinutes()) / 60;
    arms[2].rotation.z = (-TAU * t.getSeconds()) / 60;
  };
}

export function makeSigns(scene: T.Scene) {
  const parts = [marquee(scene), lyricProjector(scene), bulbs(scene), clock(scene)];
  return (f: RoomFrame, reduced: boolean) => parts.forEach((update) => update(f, reduced));
}
