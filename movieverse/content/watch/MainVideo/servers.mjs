export function playbackServers({ movieId, type, season, episode }) {
  if (!/^[1-9]\d*$/.test(String(movieId))) return [];
  const id = String(movieId);
  const tv = type === "tv";
  if (tv && (!Number.isInteger(season) || season < 0 ||
      !Number.isInteger(episode) || episode < 1)) return [];
  const path = tv ? `tv/${id}/${season}/${episode}` : `movie/${id}`;
  return [
    ["Quantum", `https://vidlink.pro/${path}?player=jw`],
    ["Nova", `https://vidfast.pro/${path}?autoPlay=true`],
    ["Movio", `https://vidsrc.cc/v2/embed/${path}?autoPlay=true`],
    ["Turbo", `https://vidsrc.icu/embed/${path}?autoPlay=true`],
    ["Astro", `https://hexa.su/watch/${path}?autoPlay=true`],
  ];
}

export function defaultPlaybackServer(servers, { preferred }) {
  return servers.find(([server]) => server === preferred)
    ?? servers.find(([server]) => server === "Nova") ?? servers[0] ?? null;
}

export function nextPlaybackServer(servers, current) {
  if (servers.length < 2) return null;
  const index = servers.findIndex(([server]) => server === current);
  return servers[(index + 1) % servers.length];
}
