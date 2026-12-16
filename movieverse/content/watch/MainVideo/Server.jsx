"use client";

import React, { useEffect, useMemo } from "react";
import { useWatchContext } from "@/context/Watch";
import { defaultPlaybackServer, nextPlaybackServer, playbackServers } from "./servers.mjs";


const Server = () => {
  const { MovieId, setWatchInfo, watchInfo, MovieInfo, episode, episodes, season } =
    useWatchContext();

  const type = MovieInfo?.type;
  const servers = useMemo(
    () => playbackServers({ movieId: MovieId, type, season, episode }),
    [MovieId, type, season, episode]
  );

  const changeServer = (item, remember = true) => {
    if (!item) return;
    const [serverName, url] = item;
    setWatchInfo(prev => ({ ...prev, url, iframe: true, loading: false, serverName }));
    if (remember) {
      try { localStorage.setItem("preferredServer", serverName); } catch {}
    }
  };

  useEffect(() => {
    let preferred;
    try { preferred = localStorage.getItem("preferredServer"); } catch {}
    const selected = defaultPlaybackServer(servers, { movieId: MovieId, type, preferred });
    if (!selected) return;
    const [serverName, url] = selected;
    const watchdata = episodes.find(ep => ep.episode_number === episode);
    setWatchInfo(prev => ({ ...prev, url, iframe: true, loading: false, serverName, watchdata }));
  }, [MovieId, type, episode, episodes, servers, setWatchInfo]);

  const next = nextPlaybackServer(servers, watchInfo?.serverName);
  return (
    <div className="w-full flex flex-col gap-1">
      <div className="bg-[#323044] h-full w-full px-4 flex items-center gap-8 max-[880px]:py-2 max-[515px]:flex-col max-[515px]:gap-5">
        <div>Server</div>

        <div className="flex gap-2 flex-wrap max-[515px]:justify-center">
          {servers.map((item) => (
            <button
              type="button"
              aria-pressed={watchInfo?.serverName === item[0]}
              key={item[0]}
              onClick={() => changeServer(item)}
              style={{
                background:
                  watchInfo?.serverName === item[0] ? "#4a446c" : undefined,
              }}
              className="px-4 py-[6px] text-[15px] bg-[#413d57] hover:bg-[#4a446c] border border-[#5b5682] rounded-md cursor-pointer"
            >
              {item[0]}
            </button>
          ))}
          {next && (
            <button type="button" className="px-3 py-1 underline" onClick={() => changeServer(next, false)}>
              Try next server
            </button>
          )}
        </div>
      </div>

      <div className="bg-[#2a2838] px-4 py-2 flex items-center gap-2 text-amber-400/80 text-xs">
        <span>⚠</span>
        <span>If playback stalls or a source is unavailable, try the next server. Availability varies by title and server.</span>
      </div>
    </div>
  );
};

export default Server;
