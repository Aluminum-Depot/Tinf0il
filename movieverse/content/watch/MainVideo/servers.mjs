export function playbackServers({ movieId, type, season, episode, imdbId }) {
  if (!/^[1-9]\d*$/.test(String(movieId))) return [];
  const id = String(movieId);
  const tv = type === "tv";
  if (tv && (!Number.isInteger(season) || season < 0 ||
      !Number.isInteger(episode) || episode < 1)) return [];
  const path = tv ? `tv/${id}/${season}/${episode}` : `movie/${id}`;
  const fallbacks = type === "movie" ? [
    ...(/^tt\d{7,10}$/.test(imdbId ?? "")
      ? [["AutoEmbed", `https://autoembed.me/movie/imdb/${imdbId}?autoplay=1`]] : []),
    ["Videasy", `https://player.videasy.ws/embed/movie/${id}?autoplay=1`],
  ] : [];
  return [
    ...fallbacks,
    ["Quantum", `https://vidlink.pro/${path}?player=jw`],
    ["Nova", `https://vidfast.pro/${path}?autoPlay=true`],
    ["Movio", `https://vidsrc.cc/v2/embed/${path}?autoPlay=true`],
    ["Turbo", `https://vidsrc.icu/embed/${path}?autoPlay=true`],
    ["Astro", `https://hexa.su/watch/${path}?autoPlay=true`],
    ["Rift", `https://embed.vidrift.net/embed/${path}`],
  ];
}

export function automaticPlaybackServer(servers) {
  return servers.find(([name]) => name === "Nova")
    ?? servers[0] ?? null;
}

export function selectPlaybackServer(servers, choice, media) {
  return servers.find(([name]) => name === choice) ?? automaticPlaybackServer(servers, media);
}

