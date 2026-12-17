// Portable, silent review player. The production integration remains in main.ts.
import { mountRoom } from "./room";
import { VisualSet } from "./preview";
import { getActiveLyricIndex } from "../lyrics/lyricsClient";
import { PlaybackBeatClock } from "../dj/beatClock";
import { getParty3D, initializePartyMode, updatePartyMode } from "../partyMode";
import { DEFAULT_ROOM_LIGHT_BARS } from "../roomLightBars";
import {
  DEFAULT_ROOM_SPOTLIGHTS,
  deriveSpotlightAlbumColors,
  type AlbumLightColors,
} from "../roomSpotlights";
import { DEFAULT_ROOM_PERFORMANCE_LIGHTING } from "../roomPerformanceLighting";
import { DEFAULT_STRING_LIGHT_SETTINGS } from "./festoon";
import { shouldBeginEarlyCinematic } from "../dj/earlyCinematicPolicy";
import "./standalone.css";

declare const STUDIO_ASSETS: { model: string; room: string };
const byId = (id: string) => document.getElementById(id)!;
const set = new VisualSet(),
  beat = new PlaybackBeatClock();
const seek = byId("seek") as HTMLInputElement;
const rgb = (hex: string): [number, number, number] =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const images = new Map<string, Promise<HTMLImageElement | null>>();
const image = (url: string) => {
  if (!images.has(url)) {
    const img = new Image();
    img.src = url;
    images.set(
      url,
      img.decode().then(
        () => img,
        () => null,
      ),
    );
  }
  return images.get(url)!;
};
const pair = () => deriveSpotlightAlbumColors(rgb(set.palette()[0]), rgb(set.palette()[1]));
const colors = pair(),
  slots = new Map();
let target = pair(),
  id = "",
  winter = true,
  lyrics = true;
let queue = set.queue(),
  lines = set.lyrics();
const stop = (e: unknown) => {
  byId("opening").hidden = false;
  byId("opening").textContent =
    "The room needs WebGL 2. Open this file in a current desktop browser with graphics acceleration enabled.";
  console.error(e);
};
async function start() {
  initializePartyMode();
  const scene = await mountRoom(byId("room"), stop, STUDIO_ASSETS);
  const link = document.querySelector<HTMLAnchorElement>("[data-pixel]")!;
  link.textContent = "Snow";
  link.removeAttribute("href");
  link.tabIndex = 0;
  link.setAttribute("role", "button");
  link.title = "Toggle winter mode";
  link.setAttribute("aria-pressed", "true");
  link.onclick = () => {
    winter = !winter;
    link.setAttribute("aria-pressed", String(winter));
  };
  link.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      link.click();
    }
  };
  byId("next").onclick = () => set.change(1);
  byId("prev").onclick = () => set.change(-1);
  byId("play").onclick = () => set.toggle();
  byId("words").onclick = () => {
    lyrics = !lyrics;
    byId("words").setAttribute("aria-pressed", String(lyrics));
  };
  seek.oninput = () => set.seek(seek.valueAsNumber / 1000);
  document.addEventListener("keydown", (e) => {
    if ((e.target as Element).closest("a,button,input")) return;
    if (e.code === "Space") {
      e.preventDefault();
      set.toggle();
    }
    if (e.key === "ArrowRight") set.change(1);
    if (e.key === "ArrowLeft") set.change(-1);
  });
  let prev = 0;
  function tick(now: number) {
    const t = set.current();
    if (t.trackId !== id) {
      id = t.trackId || "";
      target = pair();
      queue = set.queue();
      lines = set.lyrics();
      byId("track").textContent = t.title;
    }
    const mix = 1 - Math.exp(-Math.min(260, now - prev) / 880);
    prev = now;
    for (const key of Object.keys(colors) as (keyof AlbumLightColors)[]) {
      for (let j = 0; j < 3; j++) colors[key][j] += (target[key][j] - colors[key][j]) * mix;
    }
    const bpm = t.tempoBpm || 100;
    const timing = beat.read(t, bpm, "demo", null, Date.now());
    const time = timing?.trackProgressMs ?? t.progressMs;
    const line = lines.syncedLyrics[getActiveLyricIndex(lines.syncedLyrics, time)]?.text || "";
    const next = queue[0];
    const early = shouldBeginEarlyCinematic(t, { trackId: next.id, albumArtUrl: next.albumArtUrl }, true);
    updatePartyMode({
      now,
      trackKey: id,
      title: t.title,
      album: t.album,
      artist: t.artist,
      bpm,
      bpmSource: "demo",
      speaking: false,
      playing: t.isPlaying,
      primary: colors.primary,
      secondary: colors.secondary,
      wallBarsSwapped: false,
    });
    scene.render({
      time: now / 1000,
      track: t,
      timing,
      queue,
      upcomingId: early ? next.id : null,
      holdSleeve: false,
      albumSlots: slots,
      image,
      activeLine: line,
      lyricsStatus: "found",
      lyricEnabled: lyrics,
      marquee: {
        title: (t.isPlaying ? "TITLE: " : "PAUSED: ") + t.title,
        artist: "ARTIST: " + t.artist,
        albumLine: "ALBUM: " + t.album,
      },
      colors,
      nod: true,
      speaking: false,
      winter,
      twinkle: true,
      showWall: true,
      warm: 0.54,
      showCurrent: true,
      showCrate: true,
      showQueue: true,
      clock: false,
      speakerPulse: 1,
      speakerScale: 1,
      lightBars: DEFAULT_ROOM_LIGHT_BARS,
      spot: DEFAULT_ROOM_SPOTLIGHTS,
      particles: { enabled: true, count: 14, visibility: 0.65 },
      performance: DEFAULT_ROOM_PERFORMANCE_LIGHTING,
      strings: DEFAULT_STRING_LIGHT_SETTINGS,
      party: getParty3D(),
    });
    const play = byId("play"),
      label = t.isPlaying ? "Pause" : "Play";
    if (play.title !== label) {
      play.title = label;
      play.setAttribute("aria-label", label);
      play.classList.toggle("running", t.isPlaying);
    }
    seek.value = String(Math.round((1000 * t.progressMs) / t.durationMs));
    byId("opening").hidden = true;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
start().catch(stop);
