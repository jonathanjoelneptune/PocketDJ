import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { headNodIntensityDuringTrack } from "../dj/headNodPolicy";
import { stepVinylAngle, type DeckSide } from "../dj/vinylMath";
import { speakerBeatPhase } from "../dj/speakerPulse";
import { crate } from "./architecture";
import {
  Batch,
  TAU,
  attach,
  basic,
  block,
  clamp,
  cylinder,
  glow,
  group,
  pool,
  smooth,
  surface,
} from "./geometry";
import { jacket, plaque, Pressings } from "./library";
import { Transport } from "./transport";
import type { RoomFrame } from "./state";

function vinyl(p: T.Object3D, art: Pressings, x: number) {
  const pivot = group(p, "Printed vinyl", x, 2.608, 1.26),
    mat = basic(0xece7df, art.blank);
  const label = attach(pivot, new T.Mesh(new T.CircleGeometry(0.526, 64), mat));
  label.rotation.x = -Math.PI / 2;
  cylinder(pivot, basic(0xffcd6b), 0.041, 0.014, 0, 0.005, 0);
  return { pivot, mat };
}

function displays(p: T.Group, art: Pressings) {
  const now = group(p, "Now playing stand", -3.61, 1.438, -8.69);
  now.rotation.y = 0.17;
  block(now, surface(0x39212c), 2.055, 0.355, 0.72, 0, 0, 0, 0.046);
  block(now, surface(0x432926), 1.987, 2.237, 0.103, 0, 1.222, -0.176, 0.031);
  plaque(now, "NOW PLAYING", 0, 2.254, -0.043, 1.95);
  const live = jacket(now, "Now playing", 0, 1.102, 0, 1.92, art);
  live.mesh.rotation.x = -0.14;
  const bin = group(p, "Queue bin", 2.887, 0, 2.32);
  bin.rotation.y = -0.34;
  const b = new Batch(bin);
  crate(b, 0, 0, 1.265, 0.847, 1.48);
  b.finish();
  pool(bin, 0, 0, 2.11, 2.1, 0.95, undefined, 0.01);
  plaque(bin, "NEXT UP", 0, 0.45, 0.763, 1.057);
  const next = jacket(bin, "Next up", 0, 1.307, 0.541, 1.076, art);
  next.mesh.rotation.x = -0.2;
  const upNext = jacket(bin, "On deck", 0, 1.202, 0.337, 1.076, art);
  upNext.mesh.rotation.x = -0.23;
  const reveal = jacket(p, "Album reveal", 0, 3.396, 1.04, 1.24, art);
  const disc = vinyl(p, art, 0);
  cylinder(disc.pivot, surface(0x0d0e18), 0.572, 0.043, 0, -0.024, 0);
  const source = new T.Vector3(),
    dest = new T.Vector3();
  return { bin, now, live, next, upNext, reveal, disc, source, dest };
}

// Match the beat grid and use the exact sample phase for the hand and vinyl.
function beatAt(f: RoomFrame) {
  const b = f.timing;
  if (!b) return 0;
  if (b.phaseSource === "beat-map" && b.beatTimesMs?.length) {
    let lo = 0,
      hi = b.beatTimesMs.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (b.beatTimesMs[mid] <= b.trackProgressMs) lo = mid + 1;
      else hi = mid;
    }
    return lo - 1 + speakerBeatPhase(b);
  }
  return ((b.trackProgressMs - b.beatOffsetMs) * b.bpm) / 60000;
}

export async function makeBooth(scene: T.Scene, art: Pressings, model = "./assets/3d/dj-nes.glb") {
  const file = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model);
  const p = group(scene, "DJ NES • performance", 0, 0.089, 0);
  p.add(file.scene);
  file.scene.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
    if (o instanceof T.SkinnedMesh) o.frustumCulled = false;
  });
  const mixer = new T.AnimationMixer(file.scene);
  const clips = file.animations.map((clip) => ({
    name: clip.name,
    action: mixer.clipAction(clip).play(),
    weight: 0,
  }));
  const decks = (["left", "right"] as DeckSide[]).map((side, i) => {
    const s = i ? 1 : -1;
    const record = file.scene.getObjectByName(i ? "DeckB" : "DeckA")!;
    return { side, s, record, ...vinyl(p, art, 1.329 * s) };
  });
  const lamp = glow(p, 0xf7a447, 0, 2.685, 1.788, 0.61, 0.32, 0.54);
  const led = [-1, 1].map((s) => {
    const lens = basic(0x63ff92);
    block(p, lens, 0.076, 0.008, 0.085, s * 0.478, 2.562, 1.827);
    return { lens, aura: glow(p, 0x63ff92, s * 0.478, 2.581, 1.827, 0.297, 0.205, 0.79) };
  });
  const meters = Array.from({ length: 4 }, (_, j) => {
    const mat = basic(0x54f8bc);
    const bar = block(p, mat, 0.021, 0.005, 0.341, [-0.362, -0.123, 0.123, 0.362][j] + 0.088, 2.527, 1.492);
    return { bar, mat };
  });
  const phone = group(p, "Phone", 0.079, 3.367, 1.127);
  phone.rotation.set(0.278, 0.067, -0.104);
  block(phone, surface(0x263552), 0.466, 0.846, 0.084, 0, 0, 0, 0.041);
  block(phone, basic(0x8db6ed), 0.426, 0.774, 0.012, 0, 0, -0.044, 0.006);
  block(phone, surface(0x141526), 0.187, 0.199, 0.026, -0.109, 0.29, 0.047, 0.012);
  for (const y of [0.244, 0.334]) cylinder(phone, basic(0x55749f), 0.034, 0.021, -0.141, y, 0.068, true);
  cylinder(phone, basic(0xfdeacb), 0.017, 0.015, -0.067, 0.309, 0.068, true);
  const screenLight = attach(p, new T.PointLight(0x81b3ff, 0, 2.3), 0.084, 3.723, 0.951);
  for (const s of [-1, 1]) pool(p, s * 1.119, 0.191, 1.11, 1.62, 0.92, undefined, 0.005);
  pool(p, 0, 0.68, 6.52, 4.52, 0.98, undefined, 0.004);
  for (const s of [-1, 1]) pool(p, s * 1.989, 1.86, 1.22, 1.12, 0.93, undefined, 0.008);
  const { bin, now, live, next, upNext, reveal, disc, source, dest } = displays(p, art);
  const transport = new Transport();
  let angle = 0,
    beat = 0,
    initialized = false,
    activeSeconds = 0,
    queuedUrl = "",
    swapAt = 0;
  return (f: RoomFrame, dt: number, pulse: number, reduced: boolean) => {
    const { track, queue, time } = f;
    const preload = art.fetch(queue[0]?.albumArtUrl, f);
    transport.update(
      dt,
      track,
      queue[0],
      f.upcomingId,
      !!preload,
      track.durationMs - (f.timing?.trackProgressMs ?? track.progressMs),
      reduced,
    );
    const flight = transport.flight,
      t = flight?.elapsed ?? -1;
    const entering = smooth((t - 0.05) / 0.755),
      leaving = smooth((t - 2.245) / 1.08);
    const hold = f.holdSleeve ? 1 : smooth((t - 0.082) / 0.69) * (1 - smooth((t - 2.101) / 0.618));
    const showTrack = flight?.id === queue[0]?.id && flight?.predicted ? 1 : 0;
    const incoming = queue[showTrack]?.albumArtUrl;
    if (incoming && queuedUrl !== incoming) {
      swapAt = time;
      queuedUrl = incoming;
    }
    next.mat.map = art.fetch(incoming, f) || art.blank;
    upNext.mat.map = art.fetch(queue[showTrack + 1]?.albumArtUrl, f) || art.blank;
    bin.visible = f.showCrate;
    next.mesh.visible = !!(f.showQueue && incoming);
    next.mesh.position.y = 1.307 - 0.37 * (1 - smooth((time - swapAt) / 0.49));
    upNext.mesh.visible = !!(next.mesh.visible && queue[showTrack + 1]);
    live.mat.map = art.fetch(transport.sleeve, f) || art.blank;
    now.visible = f.showCurrent && !!transport.sleeve;
    live.mesh.scale.setScalar(1.92 * (1 - leaving * (t < 3.32 ? 1 : 0)));
    reveal.mesh.visible = !!(f.holdSleeve || (flight && t < 3.32));
    if (reveal.mesh.visible) {
      const cover = art.fetch(flight?.url || track.albumArtUrl, f) || art.blank;
      reveal.mat.map = cover;
      const a = f.holdSleeve ? 1 : entering,
        b = f.holdSleeve ? 0 : leaving;
      source.set(0, 1.307, 0.541).applyQuaternion(bin.quaternion).add(bin.position);
      dest.set(0, 1.102, 0).applyQuaternion(now.quaternion).add(now.position);
      reveal.mesh.position.set(
        source.x * (1 - a) + b * dest.x - 1.42 * Math.sin(b * Math.PI),
        source.y + (3.396 - source.y) * a + (dest.y - 3.396) * b + Math.sin(Math.PI * (a + b)) * 1.14,
        source.z +
          (1.038 - source.z) * a +
          (dest.z - 1.038) * smooth((b - 0.235) / 0.765) +
          Math.sin(Math.PI * a) * 0.41 +
          0.38 * Math.sin(b * Math.PI),
      );
      reveal.mesh.position.y += Math.sin(Math.PI * b) * 2.25;
      reveal.mesh.rotation.set(
        -0.2 * (1 - a) - 0.14 * b,
        -0.34 * (1 - a) + 0.17 * b - Math.sin(Math.PI * b) * 1.12,
        0.08 * Math.sin(a * Math.PI),
      );
      reveal.mesh.scale.setScalar(1.076 + 0.164 * a + (f.showCurrent ? 0.68 : -1.24) * b);
    }
    disc.pivot.visible = !!(flight && t >= 1.735 && t < 2.77);
    if (flight && disc.pivot.visible) {
      const s = flight.side === "left" ? -1 : 1,
        u = smooth((t - 1.735) / 1.035);
      disc.mat.map = art.fetch(flight.url, f) || art.blank;
      disc.pivot.position.set(
        s * 1.329 * u,
        3.396 - 0.788 * u + 0.273 * Math.sin(u * Math.PI),
        0.966 + 0.294 * u + 0.349 * Math.sin(u * Math.PI),
      );
      disc.pivot.rotation.set(((1 - u) * Math.PI) / 2, angle * u, 0, "XYZ");
    }
    const playing = track.isPlaying && !f.speaking;
    if (playing && f.timing) beat = beatAt(f);
    if (playing) activeSeconds += dt;
    const scratchTime = (((beat % 8) + 8) % 8) / 2;
    const nod =
      f.nod && !reduced
        ? headNodIntensityDuringTrack(track.trackId || "", f.timing?.trackProgressMs ?? 0, track.durationMs)
        : 0;
    const phrase = activeSeconds % 32;
    const mix = reduced ? 0 : smooth((phrase - 11) / 0.685) * (1 - smooth((phrase - 13.53) / 0.623));
    const monitor = reduced ? 0 : smooth((phrase - 6.49) / 0.72) * (1 - smooth((phrase - 8.832) / 0.81));
    const approval = reduced ? 0 : smooth((phrase - 20.34) / 0.635) * (1 - smooth((phrase - 22.746) / 0.72));
    const vibe = 1 - mix - monitor - approval;
    const weights: Record<string, number> = playing
      ? { Scratch: nod * vibe, Quiet: (1 - nod) * vibe, Mix: mix, Monitor: monitor, Thumbs: approval }
      : f.speaking
        ? { Thumbs: 1 }
        : reduced
          ? { Standing: 1 }
          : { Phone: 1 };
    let phoneWeight = 0;
    for (const c of clips) {
      c.weight += ((weights[c.name] || 0) - c.weight) * (initialized ? 1 - Math.exp(-dt * 6.4) : 1);
      const w = c.name === "Present" ? hold : c.weight * (1 - hold);
      c.action.setEffectiveWeight(w);
      if (c.name === "Phone") phoneWeight = w;
      c.action.time = c.name === "Scratch" || c.name === "Quiet" ? scratchTime : reduced ? 0 : time % 4;
    }
    phone.visible = phoneWeight > 0.36;
    phone.scale.setScalar(smooth((phoneWeight - 0.36) / 0.42));
    screenLight.intensity = 0.33 * phoneWeight;
    initialized = true;
    mixer.update(0);
    angle = stepVinylAngle(angle, dt * 1000, playing && !reduced);
    const a = (TAU * scratchTime) / 4;
    for (const d of decks) {
      const power = 0.5 - 0.5 * d.s * Math.cos(a + 0.48);
      const kick =
        d.s *
        (3.25 * Math.sin(2 * a) +
          power * (23 * Math.sin(4 * a) + 5 * Math.sin(8 * a)) +
          (1 - power) * 4.7 * Math.sin(4 * a));
      const scratch =
        playing && !reduced
          ? ((1 - hold) * (1 - approval - mix - (d.s === 1 ? monitor : 0)) * kick * Math.PI) / 180
          : 0;
      d.record.rotation.y = d.pivot.rotation.y = -angle + scratch;
      const target = flight?.side === d.side;
      const url = target ? flight.url : transport.vinyl[d.side];
      const map = art.fetch(url, f);
      d.mat.map = map || art.blank;
      d.record.visible = !target || t >= 2.77;
      d.pivot.visible = d.record.visible && !!map;
    }
    const locked = ["spotify", "demo", "getsongbpm"].includes(f.timing?.tempoSource || "");
    const states = [
      locked ? 0x63ffb8 : f.timing ? 0xffbe40 : 0xa88076,
      !f.lyricEnabled
        ? 0x514c62
        : f.lyricsStatus === "found"
          ? 0x6aebff
          : f.lyricsStatus === "loading"
            ? 0xfbc35c
            : 0xff7c54,
    ];
    led.forEach(({ lens, aura }, i) => {
      lens.color.setHex(states[i]);
      aura.material.color.copy(lens.color);
      aura.material.opacity = 0.48 + 0.364 * pulse;
    });
    meters.forEach(({ bar, mat }, j) => {
      const level =
        playing && !reduced
          ? 0.47 + 0.29 * pulse + 0.19 * Math.sin(activeSeconds * (7.6 + j) + j * 3.47)
          : 0.071;
      bar.scale.z = level;
      bar.position.z = 1.673 - 0.171 * level;
      mat.color.setHex(level > 0.765 ? 0xffae39 : 0x32e5a0);
    });
    lamp.material.opacity = 0.16 + clamp(pulse) * 0.57;
  };
}
