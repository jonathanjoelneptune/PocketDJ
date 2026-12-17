import { build } from "vite";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

// A single file is easier to review on a phone or laptop without a dev server.
// Use JPEG compression for the illustrated prints if ffmpeg is available.
const original = "public/assets/room/pocket-dj-room-offline-v1.png";
const uri = (mime, bytes) => "data:" + mime + ";base64," + bytes.toString("base64");
let room;
try {
  const jpg = execFileSync(
    "ffmpeg",
    ["-loglevel", "error", "-i", original, "-frames:v", "1", "-q:v", "3", "-f", "mjpeg", "pipe:1"],
    { maxBuffer: 8000000 },
  );
  room = uri("image/jpeg", jpg);
} catch {
  room = uri("image/png", readFileSync(original));
}
const model = uri("model/gltf-binary", readFileSync("public/assets/3d/dj-nes.glb"));
const buildOutput = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    lib: {
      entry: "src/room3d/standalone.ts",
      formats: ["iife"],
      name: "PocketDJ",
    },
    minify: true,
  },
});
const { output } = Array.isArray(buildOutput) ? buildOutput[0] : buildOutput;
const css = output
  .filter((x) => x.type === "asset" && x.fileName.endsWith(".css"))
  .map((x) => x.source)
  .join("\n");
const js = output.find((x) => x.type === "chunk").code.replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>PocketDJ • 3D listening room</title><style>${css}</style></head>
<body><main class="stage">
<section id="room" class="room" aria-label="PocketDJ studio"></section>
<div id="opening">Loading DJ NES and the record library…</div>
<canvas id="roomPartyCanvas" hidden width="1" height="1"></canvas>
<nav id="player" aria-label="Demo player">
<span id="track"></span>
<button id="prev" title="Previous track" aria-label="Previous track"><svg viewBox="0 0 24 24"><path d="M5 5h3v14H5zM19 4 8 12l11 8Z"/></svg></button>
<button id="play" aria-label="Pause"><svg viewBox="0 0 24 24"><path class="stop" d="M6 4h4v16H6zM14 4h4v16h-4z"/><path class="start" d="M6 4v16l14-8Z"/></svg></button>
<button id="next" title="Next track" aria-label="Next track"><svg viewBox="0 0 24 24"><path d="M16 5h3v14h-3zM5 4v16l11-8Z"/></svg></button>
<input id="seek" aria-label="Demo track progress" type="range" min="0" max="1000">
<button id="words" aria-pressed="true" title="Toggle ceiling lyrics" aria-label="Toggle lyrics">CC</button>
</nav></main><script>const STUDIO_ASSETS=${JSON.stringify({ model, room })};\n${js}</script></body></html>`;
mkdirSync("docs/room3d", { recursive: true });
writeFileSync("docs/room3d/PocketDJ-3D.html", html);
console.log("Built docs/room3d/PocketDJ-3D.html", html.length);
