"use client";

import React, { useEffect, useMemo } from "react";
import { useWatchContext } from "@/context/Watch";
import { playbackServers } from "./servers.mjs";
import { orderedServers, playbackScope, playbackStorage, rememberedServer, rankPlaybackServers, startupSelection } from "./failover.mjs";

const Server = () => {
  const { MovieId, MovieInfo, season, episode, episodes, watchInfo, setWatchInfo } =
    useWatchContext();
  const type = MovieInfo?.type;
  const imdbId = MovieInfo?.imdb_id;
  const media = useMemo(() => ({ movieId: MovieId, type, season, episode }),
    [MovieId, type, season, episode]);
  const scope = playbackScope(media);
  const servers = useMemo(
    () => playbackServers({ movieId: MovieId, type, season, episode, imdbId }),
    [MovieId, type, season, episode, imdbId]
  );
  const choice = watchInfo?.serverScope === scope ? (watchInfo.serverChoice ?? "auto") : "auto";
  const watchdata = episodes.find(ep => ep.episode_number === episode);
  // Choose the initial source after mount, then let Auto keep its per-view retry order.
  useEffect(() => {
    const remembered = rememberedServer(playbackStorage(), scope);
    const order = orderedServers(servers, media, remembered);
    const ranked = remembered && order[0]?.[0] === remembered ? remembered : null;
    if (!order.length) return;
    setWatchInfo(prev => {
      if (prev.serverScope === scope && prev.url) {
        return prev.watchdata === watchdata ? prev : { ...prev, watchdata };
      }
      const { selected, checking } = ranked
        ? { selected: order[0], checking: false } : startupSelection(order);
      const [serverName, url] = selected;
      return { ...prev, url, iframe: true, loading: false, serverName,
        serverScope: scope, serverChoice: "auto", serverOrder: order, failedServers: [],
        serversExhausted: false, watchdata, checking, probeAttempted: [],
        verifiedServer: ranked };
    });
  }, [servers, media, scope, watchdata, setWatchInfo]);

  const changeServer = (event) => {
    const nextChoice = event.target.value;
    const remembered = rememberedServer(playbackStorage(), scope);
    const order = orderedServers(servers, media, remembered);
    const ranked = remembered && order[0]?.[0] === remembered ? remembered : null;
    const { selected, checking } = nextChoice === "auto" && !ranked
      ? startupSelection(order)
      : { selected: nextChoice === "auto" ? order[0] : servers.find(([name]) => name === nextChoice), checking: false };
    const next = selected;
    if (!next) return;
    const [serverName, url] = next;
    setWatchInfo(prev => ({ ...prev, url, iframe: true, loading: false,
      serverName, serverScope: scope, serverChoice: nextChoice, serverOrder: order,
      failedServers: [], serversExhausted: false, watchdata, checking, probeAttempted: [],
      verifiedServer: ranked }));
  };

  const activeName = watchInfo?.serverScope === scope ? watchInfo.serverName : null;
  if (!activeName) return null;
  const ranked = rankPlaybackServers(servers, watchInfo.verifiedServer, watchInfo.failedServers);
  return (
    <div className="flex w-full flex-col gap-1 bg-[#323044] px-3 py-2 text-sm text-white">
      <label className="flex flex-wrap items-center gap-2">
        <span>Playback server</span>
        <select value={choice} onChange={changeServer}
          className="max-w-full rounded border border-[#5b5682] bg-[#413d57] px-2 py-1">
          <option value="auto">Auto</option>
          {ranked.map(([name]) => <option key={name} value={name}>{name}</option>)}
        </select>
        {choice === "auto" && activeName && (
          <span aria-live="polite" className="text-slate-300">
            {watchInfo.serversExhausted ? "No more automatic options"
              : watchInfo.checking ? "Checking servers…" : `Using ${activeName}`}
          </span>
        )}
      </label>
      {activeName === "Rift" && (
        <p className="text-xs text-amber-200">
          Rift may open pop-ups or return the wrong video.{" "}
          {choice === "auto" && !watchInfo.serversExhausted
            ? "Use “Wrong video or not playing?” if this happens."
            : "Choose a different server if this happens."}
        </p>
      )}
    </div>
  );
};

export default Server;

