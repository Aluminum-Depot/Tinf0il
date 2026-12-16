import assert from "node:assert/strict";
import test from "node:test";
import { defaultPlaybackServer, nextPlaybackServer, playbackServers } from "./servers.mjs";

const line = { movieId: "931107", type: "movie" };
test("The Line excludes Rift and falls back from older saved Rift preferences", () => {
  const servers = playbackServers(line);
  assert.equal(servers.length, 5);
  assert.equal(servers.some(([name]) => name === "Rift"), false);
  assert.equal(defaultPlaybackServer(servers, { ...line, preferred: "Rift" })[0], "Nova");
});
test("other films retain saved provider and Nova default", () => {
  const args = { type: "movie", movieId: 278 };
  const servers = playbackServers(args);
  assert.equal(defaultPlaybackServer(servers, { ...args, preferred: "Astro" })[0], "Astro");
  assert.equal(defaultPlaybackServer(servers, { ...args, preferred: "missing" })[0], "Nova");
});
test("TV season zero and episode switching retain distinct paths", () => {
  const args = { type: "tv", movieId: 931107, season: 0, episode: 1 };
  const servers = playbackServers(args);
  assert.equal(servers[0][1], "https://vidlink.pro/tv/931107/0/1?player=jw");
  assert.equal(playbackServers({ ...args, episode: 2 })[0][1],
    "https://vidlink.pro/tv/931107/0/2?player=jw");
  assert.equal(defaultPlaybackServer(servers, { ...args, preferred: "Nova" })[0], "Nova");
});
test("invalid path parts and empty menus are handled", () => {
  assert.deepEqual(playbackServers({ ...line, movieId: "../931107" }), []);
  assert.deepEqual(playbackServers({ ...line, type: "tv", season: -1, episode: 0 }), []);
  assert.equal(defaultPlaybackServer([], line), null);
  assert.equal(nextPlaybackServer([], "Rift"), null);
});
test("next server wraps and visits all five options", () => {
  const servers = playbackServers(line);
  let name = "Nova";
  const walked = [];
  for (let i = 0; i < servers.length; i++) {
    name = nextPlaybackServer(servers, name)[0];
    walked.push(name);
  }
  assert.equal(new Set(walked).size, 5);
  assert.equal(name, "Nova");
});
