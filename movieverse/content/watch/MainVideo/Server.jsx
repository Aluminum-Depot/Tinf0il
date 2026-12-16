"use client";

import React, { useEffect, useMemo } from "react";
import { useWatchContext } from "@/context/Watch";
import { playbackServers } from "./servers.mjs";
import { orderedServers, playbackScope, playbackStorage, rememberedServer } from "./failover.mjs";

const Server = () => {
  const { MovieId, MovieInfo, season, episode, episodes, watchInfo, setWatchInfo } =
    useWatchContext();
  const type = MovieInfo?.type;
  const media = useMemo(() => ({ movieId: MovieId, type, season, episode }),
    [MovieId, type, season, episode]);
  const scope = playbackScope(media);
  const servers = useMemo(
    () => playbackServers({ movieId: MovieId, type, season, episode }),
    [MovieId, type, season, episode]
  );
  const choice = watchInfo?.serverScope === scope ? (watchInfo.serverChoice ?? "auto") : "auto";
  const watchdata = episodes.find(ep => ep.episode_number === episode);
  // Choose the initial source after mount, then let Auto keep its per-view retry order.
  useEffect(() => {
    const order = orderedServers(servers, media, rememberedServer(playbackStorage(), scope));
    if (!order.length) return;
    setWatchInfo(prev => {
      if (prev.serverScope === scope && prev.url) {
        return prev.watchdata === watchdata ? prev : { ...prev, watchdata };
      }
      const [serverName, url] = order[0];
      return { ...prev, url, iframe: true, loading: false, serverName,
        serverScope: scope, serverChoice: "auto", serverOrder: order, failedServers: [],
        serversExhausted: false, watchdata };
    });
  }, [servers, media, scope, watchdata, setWatchInfo]);

  const changeServer = (event) => {
    const nextChoice = event.target.value;
    const order = orderedServers(servers, media, rememberedServer(playbackStorage(), scope));
    const next = nextChoice === "auto" ? order[0] : servers.find(([name]) => name === nextChoice);
    if (!next) return;
    const [serverName, url] = next;
    setWatchInfo(prev => ({ ...prev, url, iframe: true, loading: false,
      serverName, serverScope: scope, serverChoice: nextChoice, serverOrder: order,
      failedServers: [], serversExhausted: false, watchdata }));
  };

  const activeName = watchInfo?.serverScope === scope ? watchInfo.serverName : null;
  if (!activeName) return null;
  return (
    <div className="flex w-full flex-col gap-1 bg-[#323044] px-3 py-2 text-sm text-white">
      <label className="flex flex-wrap items-center gap-2">
        <span>Playback server</span>
        <select value={choice} onChange={changeServer}
          className="max-w-full rounded border border-[#5b5682] bg-[#413d57] px-2 py-1">
          <option value="auto">Auto</option>
          {servers.map(([name]) => <option key={name} value={name}>{name}</option>)}
        </select>
        {choice === "auto" && activeName && (
          <span aria-live="polite" className="text-slate-300">
            {watchInfo.serversExhausted ? "No more automatic options" : `Using ${activeName}`}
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

