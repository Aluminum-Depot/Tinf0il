import { automaticPlaybackServer } from "./servers.mjs";

const storagePrefix = "tinf0il:working-player:";
const maxAge = 30 * 60 * 1000;

export function playbackStorage() {
  try { return window.sessionStorage; } catch { return null; }
}

export function playbackScope({ movieId, type, season, episode }) {
  return type === "tv" ? `tv:${movieId}:${season}:${episode}` : `movie:${movieId}`;
}

export function orderedServers(options, media, remembered) {
  const preferred = options.find(([name]) => name === remembered)
    ?? automaticPlaybackServer(options, media);
  if (!preferred) return [];
  // Give silent providers a chance only after the ones that can report progress.
  return [preferred, ...options.filter(pair => pair !== preferred)
    .sort(([a], [b]) => Number(b === "Rift" || b === "Quantum") - Number(a === "Rift" || a === "Quantum"))];
}

export function nextAttempt(order, tried, server) {
  const failed = [...new Set([...tried, server])];
  return { failed, next: order.find(([name]) => !failed.includes(name)) ?? null };
}

export function rememberedServer(storage, scope, now = Date.now()) {
  try {
    const entry = JSON.parse(storage.getItem(storagePrefix + scope));
    if (typeof entry?.name === "string" && Number.isFinite(entry.at) &&
        now >= entry.at && now - entry.at < maxAge) return entry.name;
  } catch {}
  return null;
}

export function recordServer(storage, scope, name, worked) {
  try {
    if (worked) storage.setItem(storagePrefix + scope, JSON.stringify({ name, at: Date.now() }));
    else if (rememberedServer(storage, scope) === name) storage.removeItem(storagePrefix + scope);
  } catch {}
}

export function playbackSignal(event, frame, name, url, media) {
  if (!frame || event.source !== frame || event.origin !== new URL(url).origin) return null;
  const data = event.data;
  if (!data || typeof data !== "object") return null;
  let sample;
  if (name === "Rift") {
    if (String(data.tmdbId) !== String(media.movieId) || data.mediaType !== media.type) return null;
    if (media.type === "tv" && (Number(data.season) !== media.season ||
        Number(data.episode) !== media.episode)) return null;
    if (data.type === "vidrift:wont-play") return { type: "failed" };
    if (data.type !== "vidrift:progress") return null;
    sample = data;
  } else if (name === "Quantum" && data.type === "PLAYER_EVENT" &&
      data.data?.event === "timeupdate") {
    sample = data.data;
  } else return null;
  const { currentTime, duration } = sample;
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) ||
      currentTime <= 0 || currentTime > duration) return null;
  return { type: "progress", currentTime };
}

export const startupCandidates = ["Quantum", "Rift"];
export const startupBudget = { Quantum: 5000, Rift: 12000 };

export function rankPlaybackServers(options, verified, failed = []) {
  const rank = name => name === verified ? 0 : failed.includes(name) ? 2 : 1;
  return [...options].sort(([a], [b]) => rank(a) - rank(b));
}

export function startupSelection(order, attempted = [], failed = []) {
  const probe = startupCandidates.filter(name => !attempted.includes(name) && !failed.includes(name))
    .map(name => order.find(([n]) => n === name)).find(Boolean);
  if (probe) return { selected: probe, checking: true };
  // Silence is inconclusive: keep the normal fallback, and don't blacklist silent players.
  return { selected: order.find(([name]) => !failed.includes(name)) ?? null, checking: false };
}
