"use client";

import { useState, useRef, useEffect, useCallback, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Volume2, Volume1, VolumeX } from "lucide-react";
import { MountainScene } from "./MountainScene";
import { Rain3D } from "./Rain3D";
import { LyricSlider, LyricMobile } from "./LyricSlider";

const SONG = {
  title: "The One That Got Away",
  artist: "Katy Perry",
  album: "Teenage Dream",
  year: "2010",
  duration: 230,
  genre: "Pop · Ballad",
  tags: ["NOSTALGIC", "ROMANTIC", "BITTERSWEET"],
  youtubeId: "oXEyW4rA4Z8",
};

declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady: () => void;
  }
}

const WaveformBars = memo(function WaveformBars({ playing, lightning }: { playing: boolean; lightning: boolean }) {
  const barColor = lightning ? "#ffffff" : "#D32F2F";
  const glow = lightning ? "0 0 6px 2px rgba(255,255,255,0.8)" : "none";
  return (
    <div className="flex items-end gap-[2px] h-8 sm:h-10 shrink-0">
      {Array.from({ length: 32 }, (_, i) => {
        const peak = 0.3 + Math.abs(Math.sin(i * 0.58)) * 0.55 + ((i * 7) % 5) * 0.03;
        return (
          <motion.div
            key={i}
            className={`w-[3px] h-8 sm:h-10 rounded-sm ${i >= 18 ? "hidden sm:block" : ""}`}
            style={{ background: barColor, boxShadow: glow, transformOrigin: "bottom" }}
            animate={
              playing
                ? { scaleY: [0.12, peak, 0.24, peak * 0.72, 0.16] }
                : { scaleY: 0.06 }
            }
            transition={
              playing
                ? {
                    duration: 0.85 + (i % 5) * 0.14,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: (i % 8) * 0.055,
                  }
                : { duration: 0.35, ease: "easeOut" }
            }
          />
        );
      })}
    </div>
  );
});

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function ProgressBar({
  currentTime,
  duration,
  onSeek,
}: {
  currentTime: number;
  duration: number;
  onSeek: (p: number) => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);

  const pctFrom = (clientX: number) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const shown     = scrub ?? (duration > 0 ? currentTime / duration : 0);
  const shownTime = scrub !== null ? scrub * duration : currentTime;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrub(pctFrom(e.clientX));
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    setScrub(pctFrom(e.clientX));
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    const pct = pctFrom(e.clientX);
    setScrub(null);
    onSeek(pct);
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!duration) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onSeek(Math.min(1, (currentTime + 5) / duration));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onSeek(Math.max(0, (currentTime - 5) / duration));
    }
  };

  const accent = "#D32F2F";
  const textColor = "rgba(13,13,13,0.5)";
  const trackBg = "rgba(13,13,13,0.1)";

  return (
    <div className="w-full space-y-1 select-none">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(shownTime)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setScrub(null)}
        onKeyDown={handleKeyDown}
        className="relative py-2 -my-2 cursor-pointer group touch-none outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
      >
        <div
          ref={barRef}
          className="relative h-2"
          style={{ background: trackBg, border: "1px solid #0D0D0D" }}
        >
          <div
            className="absolute left-0 top-0 h-full"
            style={{ width: `${shown * 100}%`, background: accent, boxShadow: `0 0 10px ${accent}66` }}
          />
          <div
            className="absolute top-1/2 w-3 h-3 border-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
            style={{
              left: `calc(${shown * 100}% - 6px)`,
              transform: `translateY(-50%) scale(${scrub !== null ? 1.3 : 1})`,
              background: "#FFD54F",
              borderColor: "#0D0D0D",
              opacity: scrub !== null ? 1 : undefined,
            }}
          />
        </div>
      </div>
      <div
        className="flex justify-between text-[10px] font-mono font-bold tracking-widest"
        style={{ color: textColor }}
      >
        <span>{formatTime(shownTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}

function VinylRecord({ spinning }: { spinning: boolean }) {
  // CSS animation pauses exactly where it is, so pausing never snaps the disc back
  return (
    <div
      className="relative w-full aspect-square will-change-transform"
      style={{
        animation: "vinyl-spin 4s linear infinite",
        animationPlayState: spinning ? "running" : "paused",
      }}
    >
      <div className="absolute inset-0 rounded-full bg-[#0D0D0D] border-4 border-[#0D0D0D]" />
      {[20, 30, 40, 50, 60, 70, 75].map((r) => (
        <div
          key={r}
          className="absolute rounded-full border border-white/5"
          style={{ inset: `${r * 0.5}%` }}
        />
      ))}
      <div className="absolute inset-[30%] rounded-full bg-[#D32F2F] border-2 border-[#0D0D0D] flex flex-col items-center justify-center">
        <span
          className="text-white text-[6px] sm:text-[9px] italic leading-tight text-center px-1"
          style={{ fontFamily: "var(--font-cormorant)" }}
        >
          KATY
          <br />
          PERRY
        </span>
        <div className="w-1 h-1 sm:w-2 sm:h-2 rounded-full bg-[#0D0D0D] mt-0.5 sm:mt-1" />
      </div>
    </div>
  );
}

export default function MusicSlide() {
  const [playing, setPlaying]     = useState(false);
  const [currentTime, setCurrentTime] = useState(0); // raw seconds from YT
  const [duration, setDuration]   = useState(SONG.duration);
  const [liked, setLiked]         = useState(false);
  const [volume, setVolume]       = useState(75);
  const [ready, setReady]         = useState(false);
  const [lightning, setLightning] = useState(false);
  const [isNight, setIsNight]     = useState(true);
  const [needsTap, setNeedsTap]   = useState(false);

  // Autoplay fallback: browsers block sound-on autoplay, so we start muted and
  // unmute on the first tap / keypress.
  const autoMutedRef   = useRef(false);
  const autoTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
  }, []);

  const unlockAudio = useCallback(() => {
    if (!autoMutedRef.current) return;
    autoMutedRef.current = false;
    setNeedsTap(false);
    const p = playerRef.current;
    if (p) {
      p.unMute?.();
      p.setVolume?.(75);
      const S = window.YT?.PlayerState;
      const st = p.getPlayerState?.();
      if (st !== S?.PLAYING && st !== S?.BUFFERING) p.playVideo?.();
    }
  }, []);

  useEffect(() => {
    const events: (keyof WindowEventMap)[] = ["pointerdown", "touchstart", "keydown"];
    const onGesture = () => unlockAudio();
    events.forEach((ev) => window.addEventListener(ev, onGesture, { passive: true }));
    return () => events.forEach((ev) => window.removeEventListener(ev, onGesture));
  }, [unlockAudio]);

  // Lightning flashes come from the scene itself so the sky bolt, border glow and
  // waveform fire together instead of on an unrelated random timer.
  const lightningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleLightning = useCallback(() => {
    setLightning(true);
    if (lightningTimerRef.current) clearTimeout(lightningTimerRef.current);
    lightningTimerRef.current = setTimeout(() => setLightning(false), 240);
  }, []);
  useEffect(() => () => {
    if (lightningTimerRef.current) clearTimeout(lightningTimerRef.current);
  }, []);

  const playerRef          = useRef<YT.Player | null>(null);
  const iframeContainerRef = useRef<HTMLDivElement>(null);
  // Playback clock: anchored to YT every ~200ms and extrapolated in between, so lyrics
  // and progress move smoothly instead of stepping in 250ms jumps.
  const anchorRef   = useRef({ mediaTime: 0, wallTime: 0, rate: 0 });
  const durationRef = useRef(SONG.duration);
  const readyRef    = useRef(false);
  const lastPollRef = useRef(0);
  const lastUiRef   = useRef(0);

  const reanchor = useCallback((rate?: number, mediaTime?: number) => {
    const a = anchorRef.current;
    const p = playerRef.current;
    if (typeof rate === "number") a.rate = rate;
    if (typeof mediaTime === "number") a.mediaTime = mediaTime;
    else if (p && typeof p.getCurrentTime === "function") {
      const t = p.getCurrentTime();
      if (Number.isFinite(t)) a.mediaTime = t;
    }
    a.wallTime = performance.now();
  }, []);

  const initPlayer = useCallback(() => {
    if (!iframeContainerRef.current) return;
    playerRef.current = new window.YT.Player(iframeContainerRef.current, {
      videoId: SONG.youtubeId,
      playerVars: { autoplay: 0, controls: 0, modestbranding: 1, rel: 0, showinfo: 0, iv_load_policy: 3, playsinline: 1 },
      events: {
        onReady: () => {
          const p = playerRef.current;
          const d = p?.getDuration?.();
          if (typeof d === "number" && d > 0) { durationRef.current = d; setDuration(d); }
          p?.setVolume(75);
          readyRef.current = true;
          setReady(true);
          reanchor(0);

          // Try to start right away with sound; if the browser blocks it, retry muted
          // and let the first gesture unmute.
          p?.playVideo?.();
          autoTimerRef.current = setTimeout(() => {
            const q = playerRef.current;
            if (!q) return;
            const S = window.YT?.PlayerState;
            const st = q.getPlayerState?.();
            const t = q.getCurrentTime?.() ?? 0;
            if (st === S?.PLAYING || st === S?.BUFFERING || (Number.isFinite(t) && t > 0.15)) return;
            q.mute?.();
            autoMutedRef.current = true;
            q.playVideo?.();
            // If even muted autoplay is blocked (e.g. strict mobile browsers), the
            // hint button is also a gesture that starts playback with sound.
            autoTimerRef.current = setTimeout(() => {
              const r = playerRef.current;
              if (!r) return;
              const S2 = window.YT?.PlayerState;
              const st2 = r.getPlayerState?.();
              if (st2 !== S2?.PLAYING && st2 !== S2?.BUFFERING) setNeedsTap(true);
            }, 700);
          }, 800);
        },
        onStateChange: (e: YT.OnStateChangeEvent) => {
          const s = window.YT.PlayerState;
          if (e.data === s.PLAYING) {
            const d = playerRef.current?.getDuration?.();
            if (typeof d === "number" && d > 0) { durationRef.current = d; setDuration(d); }
            setPlaying(true);
            reanchor(1);
            if (autoMutedRef.current) setNeedsTap(true);
          } else if (e.data === s.PAUSED) {
            setPlaying(false);
            reanchor(0);
          } else if (e.data === s.BUFFERING) {
            reanchor(0);
          } else if (e.data === s.ENDED) {
            setPlaying(false);
            reanchor(0, durationRef.current);
            setCurrentTime(durationRef.current);
          }
        },
      },
    });
  }, [reanchor]);

  useEffect(() => {
    if (window.YT?.Player) { initPlayer(); return; }
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
    window.onYouTubeIframeAPIReady = initPlayer;
  }, [initPlayer]);

  // Master clock — runs every frame, publishes to React at ~30fps
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const a = anchorRef.current;
      const now = performance.now();
      const p = playerRef.current;

      if (a.rate > 0 && p && readyRef.current && now - lastPollRef.current > 200 && typeof p.getCurrentTime === "function") {
        const actual = p.getCurrentTime();
        if (Number.isFinite(actual)) {
          const predicted = a.mediaTime + ((now - a.wallTime) / 1000) * a.rate;
          const err = actual - predicted;
          // Big jump = real seek/discontinuity; small error = ease toward the source
          a.mediaTime = Math.abs(err) > 1.5 ? actual : predicted + err * 0.2;
          a.wallTime = now;
        }
        lastPollRef.current = now;
      }

      const t = Math.max(0, Math.min(durationRef.current, a.mediaTime + ((now - a.wallTime) / 1000) * a.rate));

      if (now - lastUiRef.current >= 32) {
        lastUiRef.current = now;
        setCurrentTime((prev) => (Math.abs(prev - t) > 0.015 ? t : prev));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handlePlayPause = () => {
    const p = playerRef.current;
    if (!ready || !p) return;
    if (playing) {
      p.pauseVideo();
      setPlaying(false);
      reanchor(0);
    } else {
      if (autoMutedRef.current) unlockAudio();
      p.playVideo();
      setPlaying(true);
    }
  };

  const seekToTime = (time: number) => {
    const total = durationRef.current;
    const target = Math.max(0, Math.min(total, time));
    playerRef.current?.seekTo(target, true);
    anchorRef.current.mediaTime = target;
    anchorRef.current.wallTime = performance.now();
    setCurrentTime(target);
  };

  const handleSeek = (pct: number) => seekToTime(pct * durationRef.current);

  const handleRestart = () => seekToTime(0);

  const handleVolumeChange = (v: number) => { setVolume(v); playerRef.current?.setVolume(v); };

  // Theme colours driven by day/night
  // Card palette — fixed to the cream/red day look; the scene still changes behind it
  const cardBg       = "rgba(247,243,233,0.88)";
  const cardBorder   = "#0D0D0D";
  const textPrimary  = "#0D0D0D";
  const textMuted    = "rgba(13,13,13,0.4)";
  const accentColor  = "#D32F2F";
  const btnBg        = "#F7F3E9";
  const playBg       = "#D32F2F";
  const shadowStyle  = "6px 6px 0px 0px #0D0D0D";
  const footerBg     = "#0D0D0D";

  return (
    <section className="relative min-h-dvh flex items-center justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))] pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:py-20 overflow-hidden">

      {/* Hidden YouTube iframe */}
      <div ref={iframeContainerRef} className="fixed -top-[9999px] -left-[9999px] w-px h-px opacity-0 pointer-events-none" aria-hidden="true" />

      {/* Mountain background — full bleed */}
      <div className="absolute inset-0">
        <MountainScene onLightning={handleLightning} onNightChange={setIsNight} />
      </div>

      {/* 3D rain overlay */}
      <Rain3D />

      {/* Vignette overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.45) 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-[1400px] sm:px-6">

        {/* 3-column layout on desktop: left lyrics | card | right lyrics. Single column on mobile. */}
        <div className="grid grid-cols-1 xl:grid-cols-[220px_1fr_220px] 2xl:grid-cols-[280px_1fr_280px] gap-8 items-center">

          {/* LEFT lyrics column */}
          <div className="hidden xl:block w-full">
            <LyricSlider
              side="left"
              currentTime={currentTime}
              lightning={lightning}
            />
          </div>

          {/* CENTER — header + card */}
          <div className="col-span-1 flex flex-col min-w-0">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-3 sm:mb-6 flex items-center gap-2 sm:gap-3"
        >
          <span
            className="text-[10px] font-sans font-black tracking-[0.3em] uppercase"
            style={{
              color: lightning ? "#ffffff" : "rgba(255,255,255,0.95)",
              textShadow: lightning
                ? "0 0 12px rgba(255,255,255,1), 0 0 24px rgba(200,220,255,0.8)"
                : "0 1px 4px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,1)",
              transition: "color 0.1s, text-shadow 0.1s",
            }}
          >
            Now Playing
          </span>

          {/* Separator line — glows with lightning */}
          <div
            className="flex-1 h-px"
            style={{
              background: lightning ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.45)",
              boxShadow: lightning
                ? "0 0 8px 2px rgba(255,255,255,0.9), 0 0 20px 4px rgba(200,220,255,0.6)"
                : "0 0 4px 1px rgba(255,255,255,0.3)",
              transition: "background 0.1s, box-shadow 0.1s",
            }}
          />

          <WaveformBars playing={playing} lightning={lightning} />
        </motion.div>

        {/* Lyrics strip for phones / tablets */}
        <div className="xl:hidden mb-3 sm:mb-4">
          <LyricMobile currentTime={currentTime} lightning={lightning} />
        </div>

        {/* Main card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background: cardBg,
            border: `2px solid ${cardBorder}`,
            boxShadow: shadowStyle,
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-1 md:grid-cols-2">

            {/* LEFT — Vinyl */}
            <div
              className="relative p-3 sm:p-10 md:p-6 lg:p-10 flex flex-row sm:flex-col items-center sm:justify-between gap-3 sm:gap-0 min-h-0 sm:min-h-[400px]"
              style={{ background: "rgba(13,13,13,0.9)" }}
            >
              <div className="relative z-10">
                <span
                  className="text-[9px] font-sans font-black tracking-[0.25em] uppercase"
                  style={{ color: "#FFD54F" }}
                >
                  {SONG.genre}
                </span>
              </div>
              <div className="relative z-10 w-16 sm:w-48 mx-0 sm:mx-auto my-0 sm:my-6 order-first sm:order-none shrink-0">
                <VinylRecord spinning={playing} />
              </div>
              <div className="relative z-10 hidden sm:flex flex-wrap gap-2">
                {SONG.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[9px] font-sans font-black tracking-[0.2em] px-2 py-1"
                    style={{
                      border: "1px solid rgba(255,255,255,0.2)",
                      color: "rgba(255,255,255,0.5)",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Day/night label */}
              <div className="absolute top-2 right-3 sm:top-3 sm:right-3 text-[8px] sm:text-[9px] font-sans font-black tracking-widest uppercase" style={{ color: textMuted }}>
                {isNight ? "🌙 night" : "☀️ day"}
              </div>
            </div>

            {/* RIGHT — Controls */}
            <div className="p-4 sm:p-8 md:p-6 lg:p-8 flex flex-col justify-between gap-3 sm:gap-6">

              {/* Song info */}
              <div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="text-[10px] font-sans font-black tracking-[0.3em] uppercase mb-1.5 sm:mb-2"
                  style={{ color: accentColor }}
                >
                  {SONG.artist} · {SONG.year}
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="text-3xl sm:text-5xl font-light italic leading-none tracking-tight"
                  style={{ fontFamily: "var(--font-cormorant)", color: textPrimary }}
                >
                  The One That
                  <br />
                  <span className="font-bold not-italic">Got Away</span>
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="mt-2 sm:mt-3 text-[11px] sm:text-xs font-sans font-semibold tracking-widest uppercase"
                  style={{ color: textMuted }}
                >
                  {SONG.album}
                </motion.p>
              </div>

              {/* Mood meters */}
              <div className="hidden sm:block space-y-2">
                {[
                  { label: "Nostalgia", value: 95 },
                  { label: "Romance",   value: 88 },
                  { label: "Energy",    value: 62 },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center gap-2 sm:gap-3">
                    <span
                      className="text-[8px] sm:text-[9px] font-sans font-black tracking-widest uppercase w-20 sm:w-24 shrink-0"
                      style={{ color: textMuted }}
                    >
                      {label}
                    </span>
                    <div
                      className="flex-1 h-1"
                      style={{
                        background: "rgba(13,13,13,0.1)",
                        border: "1px solid rgba(13,13,13,0.2)",
                      }}
                    >
                      <motion.div
                        className="h-full"
                        style={{ background: accentColor }}
                        initial={{ width: 0 }}
                        animate={{ width: `${value}%` }}
                        transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                      />
                    </div>
                    <span
                      className="text-[9px] font-mono font-bold w-6 text-right"
                      style={{ color: textMuted }}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Progress */}
              <ProgressBar currentTime={currentTime} duration={duration} onSeek={handleSeek} />

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-3 sm:gap-x-2">

                {/* Like */}
                <motion.button
                  onClick={() => setLiked((l) => !l)}
                  whileTap={{ scale: 0.85 }}
                  className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center transition-colors shrink-0"
                  style={{ border: `2px solid ${cardBorder}`, background: liked ? "#FFD54F" : btnBg, color: textPrimary }}
                  aria-label="Like"
                >
                  <motion.span
                    className="flex items-center justify-center"
                    animate={liked ? { scale: [1, 1.4, 1] } : { scale: 1 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  >
                    <Heart
                      size={17}
                      strokeWidth={2.5}
                      style={{ color: liked ? "#D32F2F" : textPrimary }}
                      fill={liked ? "#D32F2F" : "none"}
                    />
                  </motion.span>
                </motion.button>

                {/* Restart */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleRestart}
                  className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center transition-colors shrink-0"
                  style={{ border: `2px solid ${cardBorder}`, background: btnBg, color: textPrimary }}
                  aria-label="Restart"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polygon points="19 20 9 12 19 4 19 20" />
                    <line x1="5" y1="19" x2="5" y2="5" />
                  </svg>
                </motion.button>

                {/* Play / Pause */}
                <motion.button
                  onClick={handlePlayPause}
                  whileTap={{ scale: 0.93 }}
                  whileHover={{ y: -2 }}
                  disabled={!ready}
                  className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center disabled:opacity-40 disabled:cursor-wait shrink-0"
                  style={{
                    background: playBg,
                    border: `2px solid ${cardBorder}`,
                    boxShadow: shadowStyle,
                  }}
                  aria-label={playing ? "Pause" : "Play"}
                >
                  <AnimatePresence mode="wait">
                    {playing ? (
                      <motion.svg key="pause" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ duration: 0.15 }} width="18" height="18" viewBox="0 0 24 24" fill="white">
                        <rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" />
                      </motion.svg>
                    ) : (
                      <motion.svg key="play" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ duration: 0.15 }} width="18" height="18" viewBox="0 0 24 24" fill="white">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </motion.button>

                {/* Skip */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleSeek(0.99)}
                  className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center transition-colors shrink-0"
                  style={{ border: `2px solid ${cardBorder}`, background: btnBg, color: textPrimary }}
                  aria-label="Skip"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polygon points="5 4 15 12 5 20 5 4" /><line x1="19" y1="5" x2="19" y2="19" />
                  </svg>
                </motion.button>

                {/* Volume */}
                <div className="flex items-center gap-1 shrink-0">
                  {volume === 0 ? (
                    <VolumeX size={14} style={{ color: textPrimary }} />
                  ) : volume < 50 ? (
                    <Volume1 size={14} style={{ color: textPrimary }} />
                  ) : (
                    <Volume2 size={14} style={{ color: textPrimary }} />
                  )}
                  <input
                    type="range" min={0} max={100} step={1} value={volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-10 sm:w-14 lg:w-16 xl:w-10 2xl:w-16 cursor-pointer"
                    style={{ accentColor: accentColor }}
                    aria-label="Volume"
                  />
                </div>
              </div>

              {!ready && (
                <p className="text-[9px] font-sans font-black tracking-widest uppercase text-center" style={{ color: textMuted }}>
                  Loading audio…
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div
            className="border-t-2 px-4 sm:px-8 py-1.5 sm:py-3 flex items-center justify-center sm:justify-between gap-2"
            style={{ borderColor: cardBorder, background: footerBg }}
          >
            <span className="hidden sm:inline text-[8px] sm:text-[9px] font-sans font-black tracking-[0.2em] sm:tracking-[0.3em] text-white/30 uppercase">
              Teenage Dream · 2010 · Capitol Records
            </span>
            <div className="flex gap-3">
              {["SHARE", "QUEUE", "LYRICS"].map((action) => (
                <button
                  key={action}
                  className="text-[9px] font-sans font-black tracking-[0.2em] text-white/30 uppercase transition-colors py-1 px-1"
                  style={{ color: "rgba(255,255,255,0.3)" }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = "#FFD54F")}
                  onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(255,255,255,0.3)")}
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="hidden sm:block mt-5 sm:mt-6 text-center text-[9px] sm:text-[10px] font-sans font-black tracking-[0.22em] sm:tracking-[0.4em] uppercase px-2"
          style={{ color: isNight ? "rgba(255,255,255,0.15)" : "rgba(13,13,13,0.2)" }}
        >
          Built with Next.js 16 · React 19 · Tailwind v4 · Framer Motion
        </motion.p>

          </div>{/* end center column */}

          {/* RIGHT lyrics column */}
          <div className="hidden xl:block w-full">
            <LyricSlider
              side="right"
              currentTime={currentTime}
              lightning={lightning}
            />
          </div>

        </div>{/* end 3-col grid */}
      </div>

      {needsTap && (
        <button
          type="button"
          onClick={unlockAudio}
          className="fixed left-1/2 -translate-x-1/2 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex items-center gap-2 px-4 py-2.5 text-[10px] font-sans font-black tracking-[0.2em] uppercase"
          style={{
            background: "#D32F2F",
            color: "#ffffff",
            border: "2px solid #0D0D0D",
            boxShadow: "4px 4px 0 0 #0D0D0D",
          }}
        >
          <Volume2 size={14} />
          Tap for sound
        </button>
      )}
    </section>
  );
}
