import assert from "node:assert/strict";
import test from "node:test";
import { defaultPlaybackServer, nextPlaybackServer, playbackServers } from "./servers.mjs";

const line = { movieId: "931107", type: "movie" };
test("The Line starts on the verified extra server even with an old default", () => {
  const servers = playbackServers(line);
  assert.equal(servers.length, 6);
  assert.deepEqual(defaultPlaybackServer(servers, { ...line, preferred: "Nova" }),
    ["Rift", "https://embed.vidrift.net/embed/movie/931107"]);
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
  assert.equal(servers.at(-1)[1], "https://embed.vidrift.net/embed/tv/931107/0/1");
  assert.equal(playbackServers({ ...args, episode: 2 }).at(-1)[1],
    "https://embed.vidrift.net/embed/tv/931107/0/2");
  assert.equal(defaultPlaybackServer(servers, { ...args, preferred: "Nova" })[0], "Nova");
});
test("invalid path parts and empty menus are handled", () => {
  assert.deepEqual(playbackServers({ ...line, movieId: "../931107" }), []);
  assert.deepEqual(playbackServers({ ...line, type: "tv", season: -1, episode: 0 }), []);
  assert.equal(defaultPlaybackServer([], line), null);
  assert.equal(nextPlaybackServer([], "Rift"), null);
});
test("next server wraps and visits all six options", () => {
  const servers = playbackServers(line);
  let name = "Rift";
  const walked = [];
  for (let i = 0; i < servers.length; i++) {
    name = nextPlaybackServer(servers, name)[0];
    walked.push(name);
  }
  assert.equal(new Set(walked).size, 6);
  assert.equal(name, "Rift");
});
