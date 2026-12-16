import test from "node:test";
import assert from "node:assert/strict";
import { playbackServers } from "./servers.mjs";
import { playbackScope, orderedServers, nextAttempt, rememberedServer, recordServer,
  playbackStorage, playbackSignal, rankPlaybackServers, startupSelection } from "./failover.mjs";

const movie = { movieId: 931107, type: "movie" };
const episode = { movieId: 42, type: "tv", season: 2, episode: 3 };
const frame = {};
const rift = "https://embed.vidrift.net";
const riftURL = rift + "/embed/movie/931107";
const riftData = { tmdbId: "931107", mediaType: "movie" };
const message = (data, props = {}) => ({ source: frame, origin: rift, data, ...props });

test("The Line uses the same startup checks and skips a provider that reported failure", () => {
  const order = orderedServers(playbackServers(movie), movie);
  assert.equal(startupSelection(order).selected[0], "Quantum");
  assert.equal(startupSelection(order, ["Quantum"]).selected[0], "Rift");
  const failed = playbackSignal(message({ ...riftData, type: "vidrift:wont-play" }),
    frame, "Rift", riftURL, movie);
  assert.deepEqual(failed, { type: "failed" });
  const attempt = nextAttempt(order, [], "Rift");
  assert.equal(attempt.next[0], "Nova");
  assert.deepEqual(attempt.failed, ["Rift"]);
});

test("fails each server at most once and stops after the last", () => {
  const order = orderedServers(playbackServers(episode), episode);
  assert.equal(order[0][0], "Nova");
  let active = order[0], tried = [];
  while (active) {
    assert.ok(!tried.includes(active[0]));
    const result = nextAttempt(order, tried, active[0]);
    active = result.next;
    tried = result.failed;
  }
  assert.equal(tried.length, order.length);
});

test("successful source is scoped to the exact season and episode, expires, and clears on failure", () => {
  const cache = new Map();
  const storage = { getItem: k => cache.get(k), setItem: (k,v) => cache.set(k,v), removeItem: k => cache.delete(k) };
  const scope = playbackScope(episode);
  recordServer(storage, scope, "Quantum", true);
  assert.equal(rememberedServer(storage, scope), "Quantum");
  assert.equal(orderedServers(playbackServers(episode), episode, rememberedServer(storage, scope))[0][0], "Quantum");
  assert.equal(rememberedServer(storage, playbackScope({ ...episode, episode: 4 })), null);
  assert.equal(rememberedServer(storage, playbackScope({ ...episode, season: 3 })), null);
  assert.equal(rememberedServer(storage, scope, Date.now() + 31 * 60 * 1000), null);
  recordServer(storage, scope, "Rift", false);
  assert.equal(rememberedServer(storage, scope), "Quantum");
  recordServer(storage, scope, "Quantum", false);
  assert.equal(rememberedServer(storage, scope), null);
  assert.equal(playbackStorage(), null);
  assert.equal(rememberedServer(null, scope), null);
});

test("Rift ignores unrelated frames, origins, titles, pause and invalid time", () => {
  const data = { ...riftData, type: "vidrift:progress", currentTime: 12, duration: 6000 };
  const parse = event => playbackSignal(event, frame, "Rift", riftURL, movie);
  assert.deepEqual(parse(message(data)), { type: "progress", currentTime: 12 });
  assert.equal(parse(message(data, { source: {} })), null);
  assert.equal(parse(message(data, { origin: "https://vidrift.net" })), null);
  assert.equal(parse(message({ ...data, tmdbId: 123 })), null);
  assert.equal(parse(message({ ...data, type: "vidrift:paused" })), null);
  assert.equal(parse(message({ ...data, type: "vidrift:command-error" })), null);
  assert.equal(parse(message({ ...data, currentTime: 7000 })), null);
});

test("Rift rejects another TV episode; Quantum needs its documented progress payload", () => {
  const data = { tmdbId: 42, mediaType: "tv", season: 2, episode: 4, type: "vidrift:wont-play" };
  assert.equal(playbackSignal(message(data), frame, "Rift", rift + "/embed/tv/42/2/3", episode), null);
  const qOrigin = "https://vidlink.pro";
  const quantum = { type: "PLAYER_EVENT", data: { event: "timeupdate", currentTime: 5, duration: 42 } };
  const qEvent = { source: frame, origin: qOrigin, data: quantum };
  assert.deepEqual(playbackSignal(qEvent, frame, "Quantum", qOrigin + "/tv/42/2/3", episode),
    { type: "progress", currentTime: 5 });
  assert.equal(playbackSignal(qEvent, frame, "Nova", qOrigin + "/tv/42/2/3", episode), null);
});

test("same probes for every title; timeout is not failure, so the normal fallback remains", () => {
  for (const media of [movie, episode]) {
    const order = orderedServers(playbackServers(media), media);
    assert.equal(startupSelection(order).selected[0], "Quantum");
    assert.equal(startupSelection(order, ["Quantum"]).selected[0], "Rift");
    assert.equal(startupSelection(order, ["Quantum", "Rift"]).selected[0], "Nova");
    assert.equal(startupSelection(order, ["Quantum", "Rift"]).checking, false);
  }
});

test("dropdown puts observed playback first, then unknown and explicitly failed last", () => {
  const options = playbackServers(movie);
  const ordered = rankPlaybackServers(options, "Rift", ["Nova"]);
  assert.equal(ordered[0][0], "Rift");
  assert.equal(ordered.at(-1)[0], "Nova");
  assert.equal(ordered.length, options.length);
});

test("Auto can try the added movie fallbacks without changing the startup probes", () => {
  const options = playbackServers({ ...movie, imdbId: "tt10092170" });
  const order = orderedServers(options, movie);
  assert.equal(startupSelection(order).selected[0], "Quantum");
  assert.equal(startupSelection(order, ["Quantum"]).selected[0], "Rift");
  const first = nextAttempt(order, ["Quantum", "Nova"], "Rift");
  assert.equal(first.next[0], "AutoEmbed");
  assert.equal(nextAttempt(order, first.failed, "AutoEmbed").next[0], "Videasy");
});
