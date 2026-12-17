import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { Transport } from "../src/room3d/transport.ts";
import { VisualSet } from "../src/room3d/preview.ts";

const track = (id, playing = true) => ({
  trackId: id,
  albumArtUrl: id + ".jpg",
  source: "spotify",
  isPlaying: playing,
});
const next = (id) => ({ id, albumArtUrl: id + ".jpg" });
function running() {
  const t = new Transport();
  t.update(0.016, track("a"), next("b"), null, true, 36000);
  return t;
}

test("first play places a single pressing without a false album change", () => {
  const t = running();
  assert.equal(t.flight, null);
  assert.deepEqual(t.vinyl, { left: null, right: "a.jpg" });
  assert.equal(t.sleeve, "a.jpg");
});
test("a confirmed pre-roll does not start again on Spotify confirmation", () => {
  const t = running();
  t.update(0.7, track("a"), next("b"), "b", true, 4550);
  assert.equal(t.flight.predicted, true);
  assert.equal(t.current, "right");
  assert.equal(t.flight.side, "left");
  assert.equal(t.sleeve, "a.jpg");
  t.update(3.1, track("a"), next("b"), "b", true, 1450);
  assert.equal(t.sleeve, "b.jpg");
  t.update(0.1, track("b"), next("c"), null, true, 45000);
  assert.equal(t.flight, null);
  assert.deepEqual(t.vinyl, { left: "b.jpg", right: "a.jpg" });
});
test("paused, stale, undecoded and duplicate items never trigger a pre-roll", () => {
  for (const [playing, id, guess, ready, left] of [
    [false, "b", "b", true, 4100],
    [true, "c", "b", true, 4100],
    [true, "b", "b", false, 4100],
    [true, "a", "a", true, 4100],
    [true, "b", "b", true, 5600],
    [true, "b", "b", true, 110],
  ]) {
    const t = running();
    t.update(0.1, track("a", playing), next(id), guess, ready, left);
    assert.equal(t.flight, null);
  }
});
test("a queue edit, a missing queue or a backward seek retracts the predicted LP", () => {
  for (const [queued, remaining] of [
    [next("c"), 3800],
    [undefined, 4200],
    [next("b"), 8800],
  ]) {
    const t = running();
    t.update(0.2, track("a"), next("b"), "b", true, 4910);
    t.update(0.2, track("a"), queued, null, true, remaining);
    assert.equal(t.flight, null);
    assert.equal(t.sleeve, "a.jpg");
    assert.equal(t.current, "right");
  }
});
test("skip chooses the real track and leaves the previous deck spinning", () => {
  const t = running();
  t.update(0.3, track("a"), next("b"), "b", true, 4900);
  t.update(0.1, track("c"), next("d"), null, true, 42000);
  assert.equal(t.flight.id, "c");
  assert.equal(t.flight.side, "left");
  t.update(0.9, track("c", false), next("d"), null, true, 42000);
  assert.equal(t.flight.elapsed, 0.1);
  t.update(4, track("c"), next("d"), null, true, 33000);
  assert.equal(t.flight, null);
  assert.equal(t.sleeve, "c.jpg");
  assert.equal(t.vinyl.right, "a.jpg");
});
test("reduced motion commits immediately and empty playback clears both decks", () => {
  const t = running();
  t.update(0.1, track("c"), undefined, null, false, 35000, true);
  assert.equal(t.flight, null);
  assert.equal(t.sleeve, "c.jpg");
  t.update(0.1, { ...track(null), source: "none" }, undefined, null, false, 0);
  assert.deepEqual(t.vinyl, { left: null, right: null });
  assert.equal(t.sleeve, null);
});
test("portable playback steps through the same artwork, track and lyric IDs", () => {
  const demo = new VisualSet();
  for (let i = 0; i < 5; i++) {
    const [expected] = demo.queue();
    demo.change(1);
    assert.equal(demo.current().trackId, expected.id);
    assert.equal(demo.current().albumArtUrl, expected.albumArtUrl);
    assert.equal(demo.lyrics().trackKey, expected.id);
  }
  demo.toggle();
  demo.seek(0.66);
  assert.equal(demo.current().isPlaying, false);
  assert.equal(demo.current().progressMs, 31680);
});
test("shipped Blender export contains the expected parts, clips and facial rig", () => {
  const file = readFileSync(new URL("../public/assets/3d/dj-nes.glb", import.meta.url));
  assert.equal(file.toString("utf8", 0, 4), "glTF");
  const asset = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12)));
  assert.equal(asset.skins[0].joints.length, 39);
  assert.deepEqual(asset.meshes.map((m) => m.name).sort(), ["Booth", "DJ", "DeckA", "DeckB", "Features"]);
  assert.equal(asset.meshes.find((m) => m.name === "Features").primitives[0].targets.length, 4);
  for (const clip of ["Scratch", "Standing", "Thumbs", "Quiet", "Present", "Mix", "Phone", "Monitor"])
    assert.ok(asset.animations.find((a) => a.name === clip));
});
