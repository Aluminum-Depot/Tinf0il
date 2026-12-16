"use client"

import { useWatchContext } from "@/context/Watch";
import EpInfo from "./EpInfo";
import Option from "./Option"
import Server from "./Server";
import { nextAttempt, playbackScope, playbackStorage, playbackSignal, recordServer, startupBudget, startupSelection } from "./failover.mjs";
import { findMovieFromCollection } from "@/firebase/movies";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUserInfoContext } from "@/context/UserInfoContext";
import { useWatchSettingContext } from "@/context/WatchSetting";
import { AnimatePresence, motion } from "framer-motion"

const MainVideo = () => {
  const { MovieId, MovieInfo, watchInfo, setWatchInfo, season, episode } = useWatchContext();
  const type = MovieInfo?.type;
  const media = useMemo(() => ({ movieId: MovieId, type, season, episode }),
    [MovieId, type, season, episode]);
  const scope = playbackScope(media);
  const frameRef = useRef(null);
  const url = watchInfo?.serverScope === scope ? watchInfo.url : null;
  const server = watchInfo?.serverName;
  const auto = watchInfo?.serverChoice === "auto" && Boolean(url);
  const exhausted = watchInfo?.serversExhausted;
  const checking = auto && watchInfo.checking;
  const finishProbe = useCallback((outcome) => {
    if (!checking) return;
    if (outcome === "playing") recordServer(playbackStorage(), scope, server, true);
    else if (outcome === "failed") recordServer(playbackStorage(), scope, server, false);
    setWatchInfo(prev => {
      if (!prev.checking || prev.serverScope !== scope || prev.url !== url ||
          prev.serverChoice !== "auto") return prev;
      if (outcome === "playing") return { ...prev, checking: false, verifiedServer: server };
      const probeAttempted = [...prev.probeAttempted, server];
      const failedServers = outcome === "failed" ? [...prev.failedServers, server] : prev.failedServers;
      const { selected, checking: nextChecking } = startupSelection(prev.serverOrder, probeAttempted, failedServers);
      return selected
        ? { ...prev, probeAttempted, failedServers, checking: nextChecking, serverName: selected[0], url: selected[1] }
        : { ...prev, probeAttempted, failedServers, checking: false, serversExhausted: true };
    });
  }, [checking, scope, server, url, setWatchInfo]);
  useEffect(() => {
    if (!checking) return;
    const timer = setTimeout(() => finishProbe("unknown"), startupBudget[server]);
    return () => clearTimeout(timer);
  }, [checking, server, finishProbe]);
  const failed = useCallback(() => {
    if (!auto || exhausted) return;
    if (checking) { finishProbe("failed"); return; }
    recordServer(playbackStorage(), scope, server, false);
    setWatchInfo(prev => {
      if (prev.serverScope !== scope || prev.url !== url || prev.serverChoice !== "auto" ||
          prev.serversExhausted) return prev;
      const { next, failed: failedServers } = nextAttempt(prev.serverOrder, prev.failedServers, server);
      const verifiedServer = prev.verifiedServer === server ? null : prev.verifiedServer;
      return next ? { ...prev, serverName: next[0], url: next[1], failedServers, verifiedServer }
        : { ...prev, failedServers, verifiedServer, serversExhausted: true };
    });
  }, [auto, exhausted, checking, finishProbe, scope, server, url, setWatchInfo]);
  useEffect(() => {
    if (!url || exhausted) return;
    let lastTime = null;
    let saved = false;
    const onMessage = event => {
      const signal = playbackSignal(event, frameRef.current?.contentWindow, server, url, media);
      if (signal?.type === "failed") {
        failed();
      } else if (signal?.type === "progress") {
        if (checking) {
          finishProbe("playing");
          return;
        }
        const advance = lastTime === null ? 0 : signal.currentTime - lastTime;
        if (!saved && advance > 0 && advance <= 15) {
          recordServer(playbackStorage(), scope, server, true);
          setWatchInfo(prev => prev.serverScope === scope && prev.url === url
            ? { ...prev, verifiedServer: server } : prev);
          saved = true;
        }
        lastTime = signal.currentTime;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [url, server, media, scope, failed, exhausted, checking, finishProbe, setWatchInfo]);
  const { watchSetting, setWatchSetting } = useWatchSettingContext()
  const { userInfo, isUserLoggedIn } = useUserInfoContext()
  const [isMovieExists, setIsMovieExists] = useState({})

  useEffect(() => {
    const getdata = async () => {
      const uid = userInfo?.uid
      const isExists = await findMovieFromCollection(uid, MovieInfo?.id)

      // console.log(isExists)
      setIsMovieExists(isExists)
    }

    if (isUserLoggedIn) getdata()
  }, [userInfo])


  return (
    <div className="w-full bg-[#22212c] rounded-md p-2 !pb-0 flex flex-col">
      {url && <iframe
        ref={frameRef}
        key={url}
        src={url}
        onError={failed}
        className="aspect-video z-30"
        allowFullScreen
        loading={checking ? "eager" : "lazy"}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        title={MovieInfo?.title || MovieInfo?.name || MovieInfo?.original_name || MovieInfo?.original_title}
      />}
      {auto && !exhausted && !checking && (
        <button type="button" onClick={failed} className="self-end px-2 py-1 text-xs text-slate-300 underline">
          Wrong video or not playing?
        </button>
      )}

      <Option isMovieExists={isMovieExists} />

      <div className="h-full min-h-[124px] bg-[#484460] text-slate-100 flex rounded-md overflow-hidden mt-4 shadow-[3px_13px_29px_0px_#48455fbd] max-[880px]:flex-col">
        <EpInfo episode={episode} />
        <Server />
      </div>


      {/* settings */}
      <AnimatePresence>
        {watchSetting?.light ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed top-0 left-0 w-full h-full z-20 bg-[#000000e5]'
            onClick={() => setWatchSetting(prev => ({ ...prev, light: false }))}
          ></motion.div>
        ) : null}
      </AnimatePresence>
    </div >
  )
}

export default MainVideo
