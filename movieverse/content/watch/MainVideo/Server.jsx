"use client";

import React, { useEffect, useMemo } from "react";
import { useWatchContext } from "@/context/Watch";
import { playbackServers, selectPlaybackServer } from "./servers.mjs";

const Server = () => {
  const { MovieId, MovieInfo, season, episode, episodes, watchInfo, setWatchInfo } =
    useWatchContext();
  const type = MovieInfo?.type;
  const scope = `${type}:${MovieId}:${season}:${episode}`;
  const servers = useMemo(
    () => playbackServers({ movieId: MovieId, type, season, episode }),
    [MovieId, type, season, episode]
  );
  const choice = watchInfo?.serverScope === scope ? (watchInfo.serverChoice ?? "auto") : "auto";
  const selected = selectPlaybackServer(servers, choice, { movieId: MovieId, type });
  const activeName = selected?.[0];
  const url = selected?.[1];
  const watchdata = episodes.find(ep => ep.episode_number === episode);

  useEffect(() => {
    if (!url) return;
    setWatchInfo(prev => {
      if (prev.serverScope === scope && prev.serverChoice === choice &&
          prev.url === url && prev.watchdata === watchdata) return prev;
      return { ...prev, url, iframe: true, loading: false, serverName: activeName,
        serverScope: scope, serverChoice: choice, watchdata };
    });
  }, [url, activeName, scope, choice, watchdata, setWatchInfo]);

  const changeServer = (event) => {
    const nextChoice = event.target.value;
    const next = selectPlaybackServer(servers, nextChoice, { movieId: MovieId, type });
    if (!next) return;
    const [serverName, nextUrl] = next;
    setWatchInfo(prev => ({ ...prev, url: nextUrl, iframe: true, loading: false,
      serverName, serverScope: scope, serverChoice: nextChoice, watchdata }));
  };

  if (!selected) return null;
  return (
    <div className="flex w-full flex-col gap-1 bg-[#323044] px-3 py-2 text-sm text-white">
      <label className="flex flex-wrap items-center gap-2">
        <span>Playback server</span>
        <select value={choice} onChange={changeServer}
          className="max-w-full rounded border border-[#5b5682] bg-[#413d57] px-2 py-1">
          <option value="auto">Auto</option>
          {servers.map(([name]) => <option key={name} value={name}>{name}</option>)}
        </select>
        {choice === "auto" && <span className="text-slate-300">Using {activeName}</span>}
      </label>
      {activeName === "Rift" && (
        <p className="text-xs text-amber-200">
          Rift may open pop-ups or return the wrong video. Switch servers if this happens.
        </p>
      )}
    </div>
  );
};

export default Server;
