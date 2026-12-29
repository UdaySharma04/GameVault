'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type Hls from 'hls.js';
import type { GameVideo } from '@/lib/types';
import { formatVideoTime, resolveVideoSource, type ResolvedVideoSource } from '@/lib/video';

export interface PlayableVideoItem {
  video: GameVideo;
  source: ResolvedVideoSource;
}

interface VideoPlayerModalProps {
  gameTitle: string;
  fallbackPoster?: string | null;
  items: PlayableVideoItem[];
  activeIndex: number | null;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

export function VideoPlayerModal({
  gameTitle,
  fallbackPoster,
  items,
  activeIndex,
  onSelectIndex,
  onClose,
}: VideoPlayerModalProps) {
  const isOpen = activeIndex !== null && Boolean(items[activeIndex]);
  const activeItem = isOpen && activeIndex !== null ? items[activeIndex] : null;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [qualityLabel, setQualityLabel] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const revealControls = useCallback(
    (autoHide = true) => {
      setControlsVisible(true);
      clearHideTimer();
      if (autoHide) {
        hideTimerRef.current = setTimeout(() => {
          const vid = videoRef.current;
          if (vid && !vid.paused) {
            setControlsVisible(false);
          }
        }, 2800);
      }
    },
    [clearHideTimer]
  );

  const destroyPlayback = useCallback(() => {
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {
        // Ignore teardown errors
      }
      hlsRef.current = null;
    }
    const vid = videoRef.current;
    if (vid) {
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch {
        // Ignore reset errors
      }
    }
  }, []);

  const handleClose = useCallback(() => {
    destroyPlayback();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [destroyPlayback, onClose]);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
    revealControls(true);
  }, [revealControls]);

  const toggleMute = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.muted || vid.volume === 0) {
      const nextVol = volume > 0 ? volume : 0.8;
      vid.muted = false;
      vid.volume = nextVol;
      setIsMuted(false);
      setVolume(nextVol);
    } else {
      vid.muted = true;
      setIsMuted(true);
    }
    revealControls(true);
  }, [volume, revealControls]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
    revealControls(true);
  }, [revealControls]);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const vid = videoRef.current;
      if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
      const next = Math.max(0, Math.min(vid.duration, vid.currentTime + deltaSeconds));
      vid.currentTime = next;
      setCurrentTime(next);
      revealControls(true);
    },
    [revealControls]
  );

  // Body scroll lock & Escape / keyboard shortcuts while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (activeItem?.source.kind !== 'youtube') {
        if (e.key === ' ' || e.key.toLowerCase() === 'k') {
          e.preventDefault();
          togglePlay();
        } else if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          toggleMute();
        } else if (e.key.toLowerCase() === 'f') {
          e.preventDefault();
          toggleFullscreen();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          seekBy(5);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          seekBy(-5);
        }
      }
    };

    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
      clearHideTimer();
    };
  }, [
    isOpen,
    activeItem,
    handleClose,
    togglePlay,
    toggleMute,
    toggleFullscreen,
    seekBy,
    clearHideTimer,
  ]);

  // Attach video / HLS source dynamically ONLY after user clicks a trailer
  useEffect(() => {
    if (!isOpen || !activeItem) return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);
    setQualityLabel(null);
    setControlsVisible(true);

    const { source } = activeItem;

    if (source.kind === 'youtube') {
      return () => {
        cancelled = true;
      };
    }

    const vid = videoRef.current;
    if (!vid) return;

    vid.volume = volume;
    vid.muted = isMuted;

    const tryAutoplay = () => {
      const p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // If browser blocks unmuted autoplay, retry muted so playback still starts smoothly
          if (!cancelled && vid) {
            vid.muted = true;
            setIsMuted(true);
            vid.play().catch(() => {
              if (!cancelled) setIsLoading(false);
            });
          }
        });
      }
    };

    if (source.kind === 'direct') {
      vid.src = source.url;
      vid.load();
      tryAutoplay();
      return () => {
        cancelled = true;
        destroyPlayback();
      };
    }

    // HLS (.m3u8) playback — prefer native on Safari/iOS, dynamically import hls.js elsewhere
    const canPlayNativeHls =
      vid.canPlayType('application/vnd.apple.mpegurl') !== '' ||
      vid.canPlayType('application/x-mpegURL') !== '';

    const startHls = async () => {
      try {
        const HlsModule = await import('hls.js');
        if (cancelled) return;
        const HlsCtor = HlsModule.default;

        if (HlsCtor.isSupported()) {
          const hls = new HlsCtor({
            enableWorker: true,
            lowLatencyMode: false,
            capLevelToPlayerSize: true,
            maxBufferLength: 30,
          });
          hlsRef.current = hls;

          hls.on(HlsCtor.Events.MANIFEST_PARSED, (_event, data) => {
            if (cancelled) return;
            const heights = (data.levels || [])
              .map((l) => l.height)
              .filter((h) => Number.isFinite(h) && h > 0);
            if (heights.length > 0) {
              const top = Math.max(...heights);
              setQualityLabel(top >= 1080 ? '1080p HD' : `${top}p`);
            } else {
              setQualityLabel('HD');
            }
            tryAutoplay();
          });

          hls.on(HlsCtor.Events.LEVEL_SWITCHED, (_event, data) => {
            if (cancelled) return;
            const level = hls.levels[data.level];
            if (level?.height) {
              setQualityLabel(level.height >= 1080 ? `${level.height}p HD` : `${level.height}p`);
            }
          });

          hls.on(HlsCtor.Events.ERROR, (_event, data) => {
            if (cancelled || !data.fatal) return;
            if (data.type === HlsCtor.ErrorTypes.NETWORK_ERROR) {
              setError('Unable to load this video stream. Please check your connection and try again.');
            } else if (data.type === HlsCtor.ErrorTypes.MEDIA_ERROR) {
              try {
                hls.recoverMediaError();
                return;
              } catch {
                setError('A media decoding error occurred while playing this trailer.');
              }
            } else {
              setError('This video format is not supported by your browser.');
            }
            setIsLoading(false);
            hls.destroy();
            hlsRef.current = null;
          });

          hls.loadSource(source.url);
          hls.attachMedia(vid);
          return;
        }

        if (canPlayNativeHls) {
          vid.src = source.url;
          vid.load();
          setQualityLabel('HLS');
          tryAutoplay();
          return;
        }

        setError('Adaptive HLS video playback is not supported in this browser.');
        setIsLoading(false);
      } catch {
        if (cancelled) return;
        if (canPlayNativeHls) {
          vid.src = source.url;
          vid.load();
          setQualityLabel('HLS');
          tryAutoplay();
        } else {
          setError('Unable to initialize the video player. Please try again.');
          setIsLoading(false);
        }
      }
    };

    if (canPlayNativeHls && !/chrome|chromium|firefox|edg/i.test(navigator.userAgent)) {
      vid.src = source.url;
      vid.load();
      setQualityLabel('HLS');
      tryAutoplay();
    } else {
      void startHls();
    }

    return () => {
      cancelled = true;
      destroyPlayback();
    };
    // Intentionally exclude volume/isMuted so adjusting volume doesn't reload the stream
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeIndex, retryToken, destroyPlayback]);

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const hasMultiple = items.length > 1;

  const goPrev = () => {
    if (activeIndex === null || !hasMultiple) return;
    onSelectIndex((activeIndex - 1 + items.length) % items.length);
  };

  const goNext = () => {
    if (activeIndex === null || !hasMultiple) return;
    onSelectIndex((activeIndex + 1) % items.length);
  };

  return (
    <AnimatePresence>
      {isOpen && activeItem && activeIndex !== null && (
        <motion.div
          key="video-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${gameTitle} — ${activeItem.video.title}`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-3 sm:p-6 backdrop-blur-md"
        >
          <motion.div
            key="video-modal-shell"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl overflow-hidden rounded-2xl border border-white/12 bg-[#0B0C10] shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0D0F14] px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="truncate font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A853]">
                  {gameTitle}
                  {hasMultiple && ` · ${activeIndex + 1} / ${items.length}`}
                </p>
                <h3 className="truncate font-display text-sm font-semibold text-[#F2F3F5] sm:text-base">
                  {activeItem.video.title}
                </h3>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {qualityLabel && (
                  <span className="hidden rounded-md border border-[#D4A853]/30 bg-[#D4A853]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#D4A853] sm:inline-block">
                    {qualityLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close video player"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-[#E5E7EB] transition-colors hover:border-[#D4A853]/50 hover:bg-white/[0.12] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Player Viewport */}
            <div
              ref={containerRef}
              onMouseMove={() => revealControls(true)}
              onMouseLeave={() => {
                if (isPlaying) setControlsVisible(false);
              }}
              className="group relative aspect-[16/9] w-full overflow-hidden bg-black select-none"
            >
              {activeItem.source.kind === 'youtube' ? (
                <>
                  {isLoading && (
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/75">
                      <Loader2 className="h-9 w-9 animate-spin text-[#D4A853]" />
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A1A7B3]">
                        Loading trailer...
                      </p>
                    </div>
                  )}
                  <iframe
                    key={activeItem.source.embedUrl}
                    src={activeItem.source.embedUrl}
                    title={activeItem.video.title}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    onLoad={() => setIsLoading(false)}
                    className="h-full w-full border-0"
                  />
                </>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    poster={activeItem.video.thumbnailUrl || fallbackPoster || undefined}
                    playsInline
                    preload="metadata"
                    onClick={togglePlay}
                    onDoubleClick={toggleFullscreen}
                    onLoadStart={() => setIsLoading(true)}
                    onWaiting={() => setIsLoading(true)}
                    onCanPlay={() => setIsLoading(false)}
                    onPlaying={() => {
                      setIsLoading(false);
                      setIsPlaying(true);
                      revealControls(true);
                    }}
                    onPause={() => {
                      setIsPlaying(false);
                      setControlsVisible(true);
                    }}
                    onEnded={() => {
                      setIsPlaying(false);
                      setControlsVisible(true);
                    }}
                    onLoadedMetadata={(e) => {
                      setDuration(e.currentTarget.duration || 0);
                    }}
                    onTimeUpdate={(e) => {
                      const vid = e.currentTarget;
                      setCurrentTime(vid.currentTime || 0);
                      if (vid.buffered.length > 0) {
                        setBufferedEnd(vid.buffered.end(vid.buffered.length - 1));
                      }
                    }}
                    onVolumeChange={(e) => {
                      setIsMuted(e.currentTarget.muted || e.currentTarget.volume === 0);
                      if (!e.currentTarget.muted && e.currentTarget.volume > 0) {
                        setVolume(e.currentTarget.volume);
                      }
                    }}
                    onError={() => {
                      // Only surface error if a source was actually assigned (ignore teardown reset)
                      const vid = videoRef.current;
                      if (vid && (vid.getAttribute('src') || hlsRef.current)) {
                        setError('This video could not be played. The source may be unavailable.');
                        setIsLoading(false);
                      }
                    }}
                    className="h-full w-full cursor-pointer object-contain bg-black"
                  />

                  {/* Loading Overlay */}
                  {isLoading && !error && (
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/50 backdrop-blur-[1px]">
                      <Loader2 className="h-9 w-9 animate-spin text-[#D4A853]" />
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D1D5DB]">
                        Initializing video...
                      </p>
                    </div>
                  )}

                  {/* Graceful Error Overlay */}
                  {error && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0B0C10]/95 px-6 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400">
                        <AlertTriangle className="h-6 w-6" />
                      </div>
                      <p className="font-display text-base font-semibold text-[#F2F3F5]">
                        Playback Unavailable
                      </p>
                      <p className="max-w-md text-xs text-[#9CA3AF]">{error}</p>
                      <button
                        type="button"
                        onClick={() => setRetryToken((t) => t + 1)}
                        className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#D4A853] px-4 py-2 text-xs font-semibold text-[#090A0C] transition-colors hover:bg-[#E1BA6D]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    </div>
                  )}

                  {/* Center Big Play Button when Paused */}
                  {!isPlaying && !isLoading && !error && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label="Play video"
                      className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#D4A853] text-[#090A0C] shadow-[0_8px_30px_rgba(212,168,83,0.45)] transition-transform hover:scale-105"
                    >
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    </button>
                  )}

                  {/* Custom Cinematic Control Bar */}
                  {!error && (
                    <div
                      className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 pb-3 pt-10 transition-opacity duration-250 ${
                        controlsVisible || !isPlaying ? 'opacity-100' : 'pointer-events-none opacity-0'
                      }`}
                    >
                      {/* Seek Bar */}
                      <div className="relative mb-2.5 flex h-4 cursor-pointer items-center">
                        <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20">
                          <div
                            className="absolute inset-y-0 left-0 bg-white/30"
                            style={{ width: `${bufferedPct}%` }}
                          />
                          <div
                            className="absolute inset-y-0 left-0 bg-[#D4A853]"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={duration || 0}
                          step={0.1}
                          value={Math.min(currentTime, duration || 0)}
                          aria-label="Seek video"
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            if (videoRef.current) {
                              videoRef.current.currentTime = next;
                            }
                            setCurrentTime(next);
                            revealControls(true);
                          }}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        />
                        <div
                          className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D4A853] shadow ring-2 ring-black/60 transition-transform"
                          style={{ left: `${progressPct}%` }}
                        />
                      </div>

                      {/* Buttons Row */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <button
                            type="button"
                            onClick={togglePlay}
                            aria-label={isPlaying ? 'Pause' : 'Play'}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#F2F3F5] transition-colors hover:bg-white/10 hover:text-[#D4A853]"
                          >
                            {isPlaying ? (
                              <Pause className="h-4 w-4 fill-current" />
                            ) : (
                              <Play className="ml-0.5 h-4 w-4 fill-current" />
                            )}
                          </button>

                          {hasMultiple && (
                            <div className="hidden items-center gap-1 sm:flex">
                              <button
                                type="button"
                                onClick={goPrev}
                                aria-label="Previous trailer"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#D1D5DB] transition-colors hover:bg-white/10 hover:text-white"
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={goNext}
                                aria-label="Next trailer"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#D1D5DB] transition-colors hover:bg-white/10 hover:text-white"
                              >
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          )}

                          {/* Volume */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={toggleMute}
                              aria-label={isMuted ? 'Unmute' : 'Mute'}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#F2F3F5] transition-colors hover:bg-white/10 hover:text-[#D4A853]"
                            >
                              {isMuted ? (
                                <VolumeX className="h-4 w-4" />
                              ) : (
                                <Volume2 className="h-4 w-4" />
                              )}
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={isMuted ? 0 : volume}
                              aria-label="Volume"
                              onChange={(e) => {
                                const nextVol = Number(e.target.value);
                                setVolume(nextVol);
                                setIsMuted(nextVol === 0);
                                if (videoRef.current) {
                                  videoRef.current.volume = nextVol;
                                  videoRef.current.muted = nextVol === 0;
                                }
                                revealControls(true);
                              }}
                              className="hidden h-1 w-20 cursor-pointer accent-[#D4A853] sm:block"
                            />
                          </div>

                          <span className="font-mono text-[11px] tabular-nums text-[#D1D5DB]">
                            {formatVideoTime(currentTime)}
                            <span className="mx-1 text-[#6C7280]">/</span>
                            {formatVideoTime(duration)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#F2F3F5] transition-colors hover:bg-white/10 hover:text-[#D4A853]"
                        >
                          {isFullscreen ? (
                            <Minimize className="h-4 w-4" />
                          ) : (
                            <Maximize className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Trailer Selector Strip when multiple clips exist */}
            {hasMultiple && (
              <div className="flex gap-2.5 overflow-x-auto border-t border-white/[0.08] bg-[#0D0F14] px-4 py-3 sm:px-5">
                {items.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={`${item.video.title}-${idx}`}
                      type="button"
                      onClick={() => onSelectIndex(idx)}
                      className={`group flex shrink-0 items-center gap-2.5 rounded-xl border p-1.5 pr-3 text-left transition-all ${
                        selected
                          ? 'border-[#D4A853] bg-[#D4A853]/12'
                          : 'border-white/[0.08] bg-white/[0.03] hover:border-white/20'
                      }`}
                    >
                      <div className="relative h-11 w-20 shrink-0 overflow-hidden rounded-lg bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.video.thumbnailUrl || fallbackPoster || ''}
                          alt={item.video.title}
                          loading="lazy"
                          className="h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100"
                        />
                        {selected && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-[#D4A853]">
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`max-w-[160px] truncate text-xs font-medium ${
                          selected ? 'text-[#F5F6F8]' : 'text-[#A1A7B3] group-hover:text-[#F2F3F5]'
                        }`}
                      >
                        {item.video.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function buildPlayableVideos(videos: GameVideo[]): PlayableVideoItem[] {
  const result: PlayableVideoItem[] = [];
  for (const video of videos) {
    const source = resolveVideoSource(video);
    if (source) {
      result.push({ video, source });
    }
  }
  return result;
}
