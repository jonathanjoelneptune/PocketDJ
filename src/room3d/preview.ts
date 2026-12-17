import type { NormalizedTrack } from "../state/types";
import type { LyricsPayload } from "../lyrics/lyricsClient";
import type { SpotifyCatalogTrack } from "../spotify/spotifyClient";

// A silent set for testing the full sequence without an authorized Spotify origin.
// Each entry starts mid-song so both the normal groove and the outro can be seen.
const set = [
  [
    "Neon Side Quest",
    "Pocket DJ",
    "Night Drive",
    118,
    "#152252",
    "#f48350",
    "#5ac9ff",
    "City lights beneath the stars",
    "Take the long way home",
  ],
  [
    "Static on the Dancefloor",
    "Analog Neptune",
    "After Hours",
    98,
    "#21382a",
    "#ccf045",
    "#ec7166",
    "Meet me on the dancefloor",
    "The needle finds the groove",
  ],
  [
    "Late Checkout Groove",
    "The Tiny Speakers",
    "Eastbound",
    110,
    "#381944",
    "#ff649c",
    "#ffcf6e",
    "Sunrise on a slow train",
    "One more song before we go",
  ],
  [
    "Blue Hour",
    "DJ NES",
    "Pacific Coast",
    126,
    "#102147",
    "#58ece2",
    "#ecac65",
    "Salt in the air tonight",
    "Let the tide roll in",
  ],
] as const;
function art(i: number) {
  const [, artist, album, , dark, first, second] = set[i];
  const shapes = [
    '<circle cx="270" cy="214" r="152" fill="' +
      first +
      '"/><path d="M0 308L82 200 151 274 210 177 326 296 410 192 512 325V512H0Z" fill="' +
      dark +
      '"/>',
    Array.from(
      { length: 10 },
      (_, k) =>
        '<circle cx="256" cy="230" r="' +
        (160 - k * 14) +
        '" stroke="' +
        (k % 2 ? second : first) +
        '" stroke-width="8" fill="none"/>',
    ).join(""),
    Array.from(
      { length: 13 },
      (_, k) =>
        '<path d="M-20 ' +
        (75 + 20 * k) +
        "Q174 " +
        (266 + 20 * k) +
        " 550 " +
        (36 + 20 * k) +
        '" fill="none" stroke="' +
        (k < 6 ? first : second) +
        '" stroke-width="14"/>',
    ).join(""),
    '<path d="M36 292C134 32 258 380 453 75Q303 480 36 292Z" fill="' +
      first +
      '"/><circle cx="176" cy="159" r="59" fill="' +
      second +
      '"/>',
  ][i];
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="' +
        dark +
        '"/>' +
        shapes +
        '<g text-anchor="middle" font-family="sans-serif" font-weight="900"><text x="256" y="431" font-size="54" textLength="440" lengthAdjust="spacingAndGlyphs" fill="#fff3cf">' +
        album.toUpperCase() +
        '</text><text x="256" y="474" font-size="18" letter-spacing="4" fill="' +
        second +
        '">' +
        artist.toUpperCase() +
        "</text></g></svg>",
    )
  );
}
const covers = set.map((_, i) => art(i));
export class VisualSet {
  private cursor = 0;
  private since = performance.now();
  private position = 20_000;
  private playing = true;
  private duration = 48_000;
  private elapsed() {
    return this.position + (this.playing ? performance.now() - this.since : 0);
  }
  change(dir: number) {
    this.cursor = (this.cursor + dir + set.length) % set.length;
    this.since = performance.now();
    this.position = 20_000;
  }
  toggle() {
    this.position = this.elapsed();
    this.since = performance.now();
    this.playing = !this.playing;
  }
  seek(percent: number) {
    this.position = Math.max(0, Math.min(1, percent)) * this.duration;
    this.since = performance.now();
  }
  palette() {
    return [set[this.cursor][5], set[this.cursor][6]];
  }
  current(): NormalizedTrack {
    if (this.elapsed() >= this.duration) this.change(1);
    const i = this.cursor,
      [title, artist, album, tempoBpm] = set[i];
    return {
      source: "demo",
      trackId: "visual" + i,
      isAuthenticated: false,
      isPlaying: this.playing,
      title,
      artist,
      album,
      albumArtUrl: covers[i],
      tempoBpm,
      progressMs: this.elapsed(),
      durationMs: this.duration,
      updatedAt: Date.now(),
    };
  }
  queue(): SpotifyCatalogTrack[] {
    return [1, 2, 3].map((offset) => {
      const i = (this.cursor + offset) % set.length,
        [name, artists, album] = set[i];
      return {
        id: "visual" + i,
        uri: "",
        kind: "track",
        name,
        artists,
        album,
        artistId: null,
        albumUri: null,
        albumArtUrl: covers[i],
        durationMs: this.duration,
      };
    });
  }
  lyrics(): LyricsPayload {
    const row = set[this.cursor];
    return {
      status: "found",
      trackKey: "visual" + this.cursor,
      source: "none",
      plainLyrics: "",
      syncedLyrics: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => ({
        timeMs: k * 4800,
        text: k % 3 === 0 ? "" : (row[7 + (k % 2)] as string),
      })),
    };
  }
}
