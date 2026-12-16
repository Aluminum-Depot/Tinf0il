import test from "node:test";
import assert from "node:assert/strict";
import { playbackServers, automaticPlaybackServer, selectPlaybackServer } from "./servers.mjs";

const line = { movieId: "931107", type: "movie" };
test("The Line shares the generic unverified default; manual choice still works", () => {
  const options = playbackServers(line);
  assert.equal(options.length, 6);
  assert.deepEqual(automaticPlaybackServer(options, line), ["Nova", "https://vidfast.pro/movie/931107?autoPlay=true"]);
  assert.equal(selectPlaybackServer(options, "Astro", line)[0], "Astro");
});
test("another movie defaults to Nova and can explicitly choose Rift", () => {
  const args = { movieId: 278, type: "movie" };
  const options = playbackServers(args);
  assert.equal(selectPlaybackServer(options, "auto", args)[0], "Nova");
  assert.equal(selectPlaybackServer(options, "Rift", args)[0], "Rift");
});
test("TV uses episode-specific URLs and does not inherit the movie override", () => {
  const args = { movieId: 931107, type: "tv", season: 0, episode: 2 };
  const options = playbackServers(args);
  assert.equal(selectPlaybackServer(options, "auto", args)[0], "Nova");
  assert.equal(selectPlaybackServer(options, "Rift", args)[1], "https://embed.vidrift.net/embed/tv/931107/0/2");
});
test("unknown selections fall back; invalid identifiers yield no options", () => {
  assert.equal(selectPlaybackServer(playbackServers(line), "missing", line)[0], "Nova");
  assert.deepEqual(playbackServers({ ...line, movieId: "../931107" }), []);
  assert.equal(selectPlaybackServer([], "auto", line), null);
});

