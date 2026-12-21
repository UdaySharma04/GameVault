'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EDITORIAL_EASE } from '@/components/motion-primitives';

const INTRO_SESSION_KEY = 'gamevault_intro_seen_v1';

const STAGE_MESSAGES = [
  'Entering GameVault...',
  'Unlocking gaming universes...',
  'Loading your discovery experience...',
  'Preparing your collection...',
  'Almost ready...',
];

const PARTICLES = [
  { x: '12%', y: '22%', s: 2.5, d: 6.2, delay: 0.1 },
  { x: '24%', y: '74%', s: 2, d: 7.4, delay: 0.4 },
  { x: '37%', y: '18%', s: 3, d: 8.1, delay: 0.2 },
  { x: '52%', y: '82%', s: 2, d: 6.8, delay: 0.6 },
  { x: '68%', y: '28%', s: 2.5, d: 7.6, delay: 0.3 },
  { x: '79%', y: '66%', s: 3, d: 8.4, delay: 0.5 },
  { x: '88%', y: '34%', s: 2, d: 6.5, delay: 0.2 },
  { x: '18%', y: '48%', s: 1.5, d: 7.2, delay: 0.7 },
  { x: '82%', y: '18%', s: 1.5, d: 6.9, delay: 0.1 },
  { x: '46%', y: '14%', s: 2, d: 7.8, delay: 0.4 },
  { x: '62%', y: '78%', s: 1.8, d: 7.1, delay: 0.2 },
  { x: '32%', y: '62%', s: 2.2, d: 8.2, delay: 0.8 },
];

export function GameVaultIntro() {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();

  const [visible, setVisible] = useState(false);
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [msgIdx, setMsgIdx] = useState(0);
  const [routePulse, setRoutePulse] = useState(false);
  const [initialMounted, setInitialMounted] = useState(false);

  // Full cinematic intro ONCE per browser session (never blocks app indefinitely)
  useEffect(() => {
    setInitialMounted(true);
    try {
      const seen = sessionStorage.getItem(INTRO_SESSION_KEY);
      if (seen) return;
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // If sessionStorage is blocked, skip blocking intro gracefully
      return;
    }

    if (prefersReduced) {
      setVisible(true);
      const quick = setTimeout(() => setVisible(false), 600);
      return () => clearTimeout(quick);
    }

    setVisible(true);
    const tLogo = setTimeout(() => setStage(2), 450);
    const tMsgs = setTimeout(() => setStage(3), 1250);
    const msgTimers = STAGE_MESSAGES.map((_, i) =>
      setTimeout(() => setMsgIdx(i), 1250 + i * 520)
    );
    // Hard cap exit at ~4.0s so the app is never stuck even on slow networks
    const tExit = setTimeout(() => setVisible(false), 4000);

    return () => {
      clearTimeout(tLogo);
      clearTimeout(tMsgs);
      clearTimeout(tExit);
      msgTimers.forEach(clearTimeout);
    };
  }, [prefersReduced]);

  // Shorter, tasteful transition bar on subsequent internal route navigations
  useEffect(() => {
    if (!initialMounted || visible) return;
    setRoutePulse(true);
    const t = setTimeout(() => setRoutePulse(false), 420);
    return () => clearTimeout(t);
  }, [pathname, initialMounted, visible]);

  const dismiss = () => {
    setVisible(false);
  };

  return (
    <>
      {/* Subtle top shimmer bar for fast subsequent internal navigations */}
      <AnimatePresence>
        {routePulse && !prefersReduced && (
          <motion.div
            key={`route-bar-${pathname}`}
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 1, opacity: 0.9 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.38, ease: EDITORIAL_EASE }}
            style={{ transformOrigin: 'left' }}
            className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] bg-gradient-to-r from-[#D4A853]/30 via-[#F5E0B0] to-[#D4A853]"
          />
        )}
      </AnimatePresence>

      {/* Full-Screen Cinematic First-Visit Intro */}
      <AnimatePresence>
        {visible && (
          <motion.div
            key="gamevault-intro"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
            className="fixed inset-0 z-[130] flex flex-col items-center justify-center overflow-hidden bg-[#060709] px-6 text-center"
            role="status"
            aria-label="Loading GameVault"
          >
            {/* Stage 1 — Ambient Lighting & Subtle Atmospheric Particles */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.2 }}
              className="pointer-events-none absolute inset-0"
            >
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 60% 45% at 50% 48%, rgba(212,168,83,0.16) 0%, rgba(9,10,12,0.5) 45%, #060709 85%)',
                }}
              />
              {!prefersReduced &&
                PARTICLES.map((p, idx) => (
                  <motion.span
                    key={idx}
                    style={{
                      left: p.x,
                      top: p.y,
                      width: p.s,
                      height: p.s,
                    }}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{
                      opacity: [0, 0.55, 0.15, 0.45, 0],
                      y: [12, -18, -32],
                    }}
                    transition={{
                      duration: p.d,
                      delay: p.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute rounded-full bg-[#F5E0B0]"
                  />
                ))}
            </motion.div>

            {/* Stage 2 — GameVault Emblem & Wordmark Reveal with Lighting Sweep */}
            <div className="relative z-10 flex flex-col items-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.82, y: 12 }}
                animate={{ opacity: stage >= 2 ? 1 : 0.15, scale: stage >= 2 ? 1 : 0.9, y: 0 }}
                transition={{ duration: 0.85, ease: EDITORIAL_EASE }}
                className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-[#D4A853]/55 bg-gradient-to-br from-[#D4A853]/25 via-[#D4A853]/10 to-[#090A0C] shadow-[0_0_60px_-8px_rgba(212,168,83,0.55)] sm:h-24 sm:w-24"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-10 w-10 text-[#D4A853] sm:h-12 sm:w-12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" />
                  <path d="M12 7.5v9" />
                  <path d="M8.2 10.2L12 12.5l3.8-2.3" />
                  <circle cx="12" cy="12.5" r="1.25" fill="currentColor" stroke="none" />
                </svg>
                {!prefersReduced && stage >= 2 && (
                  <motion.div
                    initial={{ x: '-140%' }}
                    animate={{ x: '240%' }}
                    transition={{ duration: 1.1, delay: 0.15, ease: EDITORIAL_EASE }}
                    className="pointer-events-none absolute inset-y-0 w-10 -skew-x-12 bg-gradient-to-r from-transparent via-[#F5E0B0]/45 to-transparent"
                  />
                )}
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, letterSpacing: '0.28em', y: 10 }}
                animate={{
                  opacity: stage >= 2 ? 1 : 0,
                  letterSpacing: stage >= 2 ? '0.06em' : '0.28em',
                  y: stage >= 2 ? 0 : 10,
                }}
                transition={{ duration: 0.85, ease: EDITORIAL_EASE }}
                className="mt-6 font-display text-4xl font-semibold text-[#F5F6F8] sm:text-5xl"
              >
                Game<span className="text-[#D4A853]">Vault</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: stage >= 2 ? 0.7 : 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="mt-2 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A1A7B3]"
              >
                Every Game. One Universe.
              </motion.p>

              {/* Stage 3 — Indeterminate Cinematic Loading Sequence (no fake percentages) */}
              <div className="mt-10 flex w-64 flex-col items-center sm:w-72">
                <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-white/10">
                  {!prefersReduced && (
                    <motion.div
                      initial={{ x: '-65%' }}
                      animate={{ x: '165%' }}
                      transition={{ duration: 1.45, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#D4A853] to-transparent"
                    />
                  )}
                </div>

                <div className="mt-4 flex h-6 items-center justify-center">
                  <AnimatePresence mode="wait">
                    {stage >= 3 && (
                      <motion.p
                        key={msgIdx}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
                        className="font-mono text-[11px] tracking-[0.06em] text-[#C2C7D0]"
                      >
                        {STAGE_MESSAGES[msgIdx]}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Skip Intro control */}
            <button
              type="button"
              onClick={dismiss}
              className="absolute right-6 bottom-6 rounded-full border border-white/12 bg-white/[0.04] px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#9CA3AF] transition-colors hover:border-[#D4A853]/50 hover:text-[#F5F6F8]"
            >
              Skip Intro
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
