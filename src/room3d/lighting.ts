import * as T from "three";
import {
  TAU,
  attach,
  basic,
  block,
  canvas,
  clamp,
  halo,
  group,
  pool,
  rng,
  surface,
  texture,
} from "./geometry";
import type { RoomFrame } from "./state";

type RGB = [number, number, number];
const tint = (v: RGB) => new T.Color().setRGB(v[0] / 255, v[1] / 255, v[2] / 255, T.SRGBColorSpace);
const up = new T.Vector3(0, 1, 0);

function wall(scene: T.Scene, s: number) {
  const p = group(scene, s < 0 ? "Left bar" : "Right bar", 9 * s, 5.27, -10.78);
  const lens = basic(0xff9944);
  block(p, surface(0x171323), 1.59, 4.14, 0.3, 0, 0, 0, 0.088);
  block(p, surface(0x5c4235), 1.465, 3.988, 0.137, 0, 0, 0.104, 0.067);
  block(p, lens, 1.359, 3.915, 0.095, 0, 0, 0.156, 0.06);
  const aura = halo(p, 0, 0, -0.213, 6.99, 10.39);
  const soft = halo(p, 0, 0, 0.235, 2.77, 6.32);
  const bounce = attach(scene, new T.PointLight(0xff8833, 21, 13, 1.57), s * 8.46, 5.55, -8.746);
  const sweep = attach(scene, new T.PointLight(0xffc854, 22, 12, 1.46), s * 9.39, 4.8, 0);
  const reflection = pool(scene, s * 6.53, 1.89, 6.1, 12, 0.29, 0xff8844, 0.094);
  return { p, aura, soft, lens, bounce, sweep, reflection, s };
}

function atmosphere(scene: T.Scene) {
  const rand = rng(529),
    buf = new T.BufferGeometry(),
    pts = new Float32Array(126 * 3);
  const seeds = Array.from({ length: 126 }, () => [
    rand() * 21 - 10.5,
    rand() * 8.9,
    0.13 + rand() * 0.16,
    rand() * 12 - 8.6,
  ]);
  buf.setAttribute("position", new T.BufferAttribute(pts, 3));
  const dust = attach(
    scene,
    new T.Points(
      buf,
      new T.PointsMaterial({
        color: 0xffe6c6,
        size: 0.076,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  dust.frustumCulled = false;
  const c = canvas(512, 256);
  for (let i = 0; i < 83; i++) {
    const x = 58 + rand() * 396,
      y = 128 + (rand() - 0.5) * 68,
      r = 15 + rand() * 66;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#ffffff34");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const map = texture(c.canvas);
  const haze = Array.from({ length: 9 }, (_, i) => {
    const h = attach(
      scene,
      new T.Sprite(
        new T.SpriteMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
      ),
    );
    h.scale.set(12 + rand() * 7, 4 + rand() * 4, 1);
    h.position.z = -8 + i * 1.41;
    return h;
  });
  return (f: RoomFrame, colors: T.Color[], time: number, level: number) => {
    const cfg = f.particles;
    dust.visible = cfg.enabled;
    if (cfg.enabled) {
      const n = Math.min(seeds.length, Math.round(cfg.count));
      buf.setDrawRange(0, n);
      dust.material.opacity = cfg.visibility;
      for (let i = 0; i < n; i++) {
        const [x, y, v, z] = seeds[i];
        pts[3 * i] = x + Math.sin(z + time * v) * 1.25;
        pts[3 * i + 1] = 0.138 + ((y + time * v * 0.45) % 9.4);
        pts[3 * i + 2] = z;
      }
      buf.attributes.position.needsUpdate = true;
    }
    haze.forEach((h, i) => {
      h.visible = level > 0.005;
      if (!h.visible) return;
      h.material.opacity =
        level * (f.party.effect === "haze" ? 0.416 : 0.085) * (0.63 + 0.3 * Math.sin(time * 0.49 + i));
      h.material.color.copy(colors[i % 2]);
      h.position.x = Math.sin(i * 37 + time * 0.159) * 8.57;
      h.position.y = 0.95 + (i % 4) * 1.24 + 0.57 * Math.sin(time * 0.338 - i);
      h.material.rotation = 0.24 * Math.sin(i + time * 0.24);
    });
  };
}

function party(scene: T.Scene) {
  // The dots share one rotating source. Intersect each ray with the room
  // bounds so that a reflection wraps around corners instead of drifting.
  const source = new T.Vector3(0, 11.94, -2.61),
    v = new T.Vector3();
  const dots = attach(
    scene,
    new T.InstancedMesh(
      new T.SphereGeometry(1, 8, 4),
      new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
      265,
    ),
  );
  dots.frustumCulled = false;
  const obj = new T.Object3D();
  const clouds = atmosphere(scene);
  const beams = Array.from({ length: 22 }, (_, i) => {
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const o = attach(scene, new T.Mesh(new T.CylinderGeometry(1, 0.06, 1, 10, 1, true), mat));
    const s = i % 2 ? 1 : -1;
    const end = pool(scene, 0, 0, 4.6, 6, 0.22, 0xff9242, 0.102);
    return { o, end, s, j: i >> 1 };
  });
  return (f: RoomFrame, colors: T.Color[], time: number, pulse: number, reduced: boolean) => {
    const { effect } = f.party;
    const level = reduced ? 0 : f.party.level;
    clouds(f, colors, time, level);
    const speed = (time * (f.timing?.bpm || 105)) / 112;
    dots.visible = effect === "disco" && level > 0.005;
    if (dots.visible) {
      dots.material.opacity = level * (0.65 + pulse * 0.29);
      for (let i = 0; i < dots.count; i++) {
        const a = i * 2.39996323 + speed * 0.43,
          y = -0.989 + (1.5268 * i) / dots.count,
          r = Math.sqrt(1 - y * y);
        v.set(r * Math.cos(a), y, r * Math.sin(a));
        const d = Math.min(
          11.45 / Math.abs(v.x),
          v.y > 0 ? 0.49 / v.y : -11.82 / v.y,
          v.z < 0 ? -7.853 / v.z : 11.42 / v.z,
        );
        obj.position.copy(source).addScaledVector(v, d);
        obj.scale.setScalar(0.046 + 0.0074 * d);
        obj.updateMatrix();
        dots.setMatrixAt(i, obj.matrix);
        dots.setColorAt(i, colors[i % 2]);
      }
      dots.instanceMatrix.needsUpdate = true;
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    }
    const laser = effect === "lasers";
    beams.forEach(({ o, end, s, j }, i) => {
      const active = laser ? j < 7 + Math.round(3 * Math.sin(speed * 0.399)) : effect === "concert" && j < 3;
      o.visible = active && level > 0.006;
      end.visible = o.visible && !laser;
      if (!o.visible) return;
      const color = colors[1 - (i % 2)];
      const a = speed * (laser ? 0.937 : 0.653) + s * 0.7;
      const x = laser
        ? s * (4.35 - j * 2.039 + 2.36 * Math.sin(a))
        : s * (4.68 - j * 3.48) + Math.sin(a + j * 0.55) * 3.27;
      const y = laser ? 1.87 + Math.sin(0.57 * a + 0.386 * j) * 1.49 : 0;
      const z = laser ? 1.24 + 4.623 * Math.sin(j * 0.52 + 0.722 * a) : -1.75 + 3.095 * Math.cos(j + a);
      v.set(x - s * 11.18, y - 11.944, z + 10.43);
      o.position.set(s * 11.18, 11.944, -10.43).addScaledVector(v, 0.5);
      const len = v.length();
      o.quaternion.setFromUnitVectors(up, v.normalize());
      const radius = laser
        ? 0.023 + 0.012 * Math.sin(2 * a + j) + 0.024 * pulse
        : 1.324 + 0.535 * Math.sin(a + j) + 0.28 * pulse;
      o.scale.set(radius, len, radius);
      o.material.color.copy(color);
      o.material.opacity = level * (laser ? 0.722 : 0.103) * (0.847 + 0.26 * pulse);
      end.position.set(x, 0.104, z);
      end.material.color.copy(color);
      end.material.opacity = level * 0.64;
    });
  };
}

export function lights(scene: T.Scene, plaster: T.MeshBasicMaterial) {
  const sky = attach(scene, new T.HemisphereLight(0xffeae4, 0xa7a0cb, 1.285));
  const key = attach(scene, new T.DirectionalLight(0xffd5a5, 1.81), -4, 9, 7);
  const rim = attach(scene, new T.DirectionalLight(0x99acff, 1.526), 3, 5, -7);
  const face = attach(scene, new T.PointLight(0xffdbac, 17.4, 8.35, 1.63), 1.78, 6.57, 2.6);
  key.castShadow = true;
  const shadow = key.shadow;
  shadow.mapSize.set(1024, 1024);
  Object.assign(shadow.camera, { left: -7, right: 7, bottom: -4.6, top: 7.6, near: 0.25, far: 23 });
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = 0.018;
  shadow.bias = -0.00043;
  shadow.radius = 2;
  const bars = [wall(scene, -1), wall(scene, 1)];
  const show = party(scene);
  let on = 1;
  return (f: RoomFrame, dt: number, pulse: number, reduced: boolean) => {
    const time = reduced ? 0 : f.time;
    const { lightBars: cfg, performance: settings, spot } = f;
    const colors = [tint(f.colors.primary), tint(f.colors.secondary)];
    if (cfg.swap) colors.reverse();
    const wash = [tint(f.colors.washPrimary), tint(f.colors.washSecondary)];
    on += ((f.track.isPlaying ? 1 : 0) - on) * (1 - Math.exp(-dt * 1.62));
    const exposure = 1 - (1 - on) * settings.idleDim;
    sky.intensity = 1.285 * exposure;
    key.intensity = 1.81 * exposure;
    rim.intensity = 1.526 * exposure;
    face.intensity = (17.4 + 1.34 * pulse) * exposure;
    plaster.color.setHex(f.lyricEnabled && f.activeLine ? 0xd4bdbc : 0x9e8e91).multiplyScalar(exposure);
    bars.forEach(({ p, aura, soft, lens, bounce, sweep, reflection, s }, i) => {
      p.visible = cfg.enabled;
      const x = ((i ? cfg.rightX : cfg.leftX) / 100 - 0.5) * 47.96;
      p.position.set(x, 4.02 + (0.5 - (cfg.top + cfg.height * 0.5) / 100) * 27.08, -10.78);
      p.scale.set(cfg.width / 3.2, cfg.height / 15, 1);
      const motion = reduced || !cfg.motion ? 1 : 0.891 + 0.074 * Math.sin(time * 1.223 + i) + pulse * 0.154;
      const rest = cfg.pauseMode === "lit" ? 1 : cfg.pauseMode === "off" ? 0 : 0.113;
      const power = (on + (1 - on) * rest) * cfg.brightness * motion;
      lens.color
        .copy(colors[i])
        .multiplyScalar(power)
        .lerp(new T.Color(0xffffff), 0.151 * clamp(power));
      aura.material.color.copy(colors[i]);
      aura.material.opacity = cfg.glow * power * 0.96;
      soft.material.color.copy(colors[i]);
      soft.material.opacity = cfg.glow * power * 0.56;
      bounce.color.copy(colors[i]);
      bounce.intensity = cfg.enabled ? power * cfg.glow * 22 : 0;
      bounce.position.x = x * 0.96;
      bounce.position.y = p.position.y;
      const a = (TAU * time) / Math.max(3, spot.speed) + i * 2.06;
      const swatch = spot.palette === "warm" ? 0xff933b : spot.palette === "cool" ? 0x638dff : null;
      if (swatch) sweep.color.setHex(swatch);
      else sweep.color.copy(spot.palette === "album" ? wash[i] : colors[i]);
      const full = spot.mode === "full";
      sweep.position.set(
        s * (9.16 - (full ? 3.13 : 1) * Math.cos(a)),
        4.36 + 1.43 * Math.sin(a),
        -2.268 + (spot.mode === "walls" ? 3.44 : 6.14) * Math.sin(a),
      );
      sweep.intensity = spot.enabled ? on * spot.strength * (41 + 3 * pulse) : 0;
      reflection.material.color.copy(wash[i]);
      reflection.material.opacity = settings.colorStrength * on * (0.287 + 0.087 * pulse);
    });
    show(f, colors, time, pulse, reduced);
  };
}
