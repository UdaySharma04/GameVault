'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, X } from 'lucide-react';
import {
  GAME_VERDICT_META,
  type GameVerdict,
  type VerdictSummary,
} from '@/lib/types';
import { useAuth, useToast } from '@/components/providers';
import { EDITORIAL_EASE } from '@/components/motion-primitives';

interface GameVerdictMeterProps {
  gameSlug: string;
  gameTitle: string;
  initialSummary: VerdictSummary;
}

const VERDICT_ORDER: GameVerdict[] = [
  'skip',
  'timepass',
  'go_for_it',
  'masterpiece',
];

// Semicircle geometry: center (130, 128), radius 96
const ARC_RADIUS = 96;
const ARC_LENGTH = Math.PI * ARC_RADIUS;
const ARC_STROKE = 20;
const ARC_PATH = `M ${130 - ARC_RADIUS} 128 A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${130 + ARC_RADIUS} 128`;

export function GameVerdictMeter({
  gameSlug,
  gameTitle,
  initialSummary,
}: GameVerdictMeterProps) {
  const { user, openAuthModal } = useAuth();
  const { toast } = useToast();

  const [summary, setSummary] = useState<VerdictSummary>(initialSummary);
  const [submitting, setSubmitting] = useState<GameVerdict | null>(null);
  const [removing, setRemoving] = useState(false);

  const dominantMeta = summary.dominantVerdict
    ? GAME_VERDICT_META[summary.dominantVerdict]
    : null;

  const segments = useMemo(() => {
    if (summary.totalVotes === 0) return [];
    const active = VERDICT_ORDER.filter((k) => summary.counts[k] > 0);
    const out: Array<{
      key: GameVerdict;
      color: string;
      dashLength: number;
      offset: number;
    }> = [];
    let cumulative = 0;
    const gap = active.length > 1 ? 3 : 0;

    for (const key of active) {
      const share = summary.counts[key] / summary.totalVotes;
      const rawLength = share * ARC_LENGTH;
      out.push({
        key,
        color: GAME_VERDICT_META[key].color,
        dashLength: Math.max(2, rawLength - gap),
        offset: -cumulative,
      });
      cumulative += rawLength;
    }
    return out;
  }, [summary]);

  const handleVote = async (verdict: GameVerdict) => {
    if (!user) {
      openAuthModal('login');
      toast('Sign in to cast your verdict on this game.', 'info');
      return;
    }
    if (submitting || removing) return;
    if (summary.userVerdict === verdict) return;

    setSubmitting(verdict);
    try {
      const res = await fetch('/api/verdicts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameSlug, gameTitle, verdict }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not save your verdict.', 'error');
        return;
      }
      setSummary(data.summary);
      toast(
        summary.userVerdict
          ? `Verdict changed to "${GAME_VERDICT_META[verdict].label}".`
          : `Voted "${GAME_VERDICT_META[verdict].label}"!`,
        'success'
      );
    } catch {
      toast('Network error while saving your verdict.', 'error');
    } finally {
      setSubmitting(null);
    }
  };

  const handleClearVote = async () => {
    if (!user || !summary.userVerdict || removing || submitting) return;
    setRemoving(true);
    try {
      const res = await fetch(
        `/api/verdicts?gameSlug=${encodeURIComponent(gameSlug)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not remove your verdict.', 'error');
        return;
      }
      setSummary(data.summary);
      toast('Your verdict was removed.', 'info');
    } catch {
      toast('Network error while removing your verdict.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <section className="surface-card flex h-full flex-col justify-between rounded-2xl p-5 sm:p-6">
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A853]">
              Community Consensus
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold text-[#F2F3F5]">
              Game Verdict Meter
            </h3>
          </div>
          {summary.userVerdict && (
            <button
              type="button"
              onClick={handleClearVote}
              disabled={removing}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium text-[#9CA3AF] transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
            >
              {removing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <X className="h-3 w-3" />
              )}
              Clear
            </button>
          )}
        </div>

        {/* Semicircular Gauge */}
        <div className="relative mx-auto flex w-full max-w-[268px] flex-col items-center">
          <svg
            viewBox="0 0 260 144"
            className="w-full overflow-visible"
            role="img"
            aria-label={`Game Verdict Meter for ${gameTitle}`}
          >
            {/* Empty Background Track */}
            <path
              d={ARC_PATH}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={ARC_STROKE}
              strokeLinecap="round"
            />
            {segments.map((seg) => (
              <motion.path
                key={seg.key}
                d={ARC_PATH}
                fill="none"
                stroke={seg.color}
                strokeWidth={ARC_STROKE}
                strokeLinecap="butt"
                initial={{ strokeDasharray: `0 ${ARC_LENGTH}`, strokeDashoffset: 0 }}
                animate={{
                  strokeDasharray: `${seg.dashLength} ${ARC_LENGTH}`,
                  strokeDashoffset: seg.offset,
                }}
                transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
              />
            ))}
          </svg>

          {/* Center Readout Inside Semicircle */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center text-center">
            {summary.totalVotes > 0 && dominantMeta ? (
              <>
                <span
                  className="font-display text-3xl font-semibold tabular-nums leading-none"
                  style={{ color: dominantMeta.color }}
                >
                  {summary.dominantPercentage}%
                </span>
                <span className="mt-1 text-xs font-semibold text-[#F2F3F5]">
                  {dominantMeta.label}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-[#7E8594]">
                  {summary.totalVotes.toLocaleString()}{' '}
                  {summary.totalVotes === 1 ? 'vote' : 'votes'}
                </span>
              </>
            ) : (
              <>
                <span className="font-display text-2xl font-semibold text-[#6C7280]">
                  —
                </span>
                <span className="mt-1 text-xs font-medium text-[#A1A7B3]">
                  No votes yet
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-[#6C7280]">
                  Be the first to vote
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Interactive 4-Category Voting Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {VERDICT_ORDER.map((key) => {
          const meta = GAME_VERDICT_META[key];
          const isSelected = summary.userVerdict === key;
          const isPending = submitting === key;
          const pct = summary.percentages[key] || 0;
          const count = summary.counts[key] || 0;

          return (
            <button
              key={key}
              type="button"
              disabled={Boolean(submitting) || removing}
              onClick={() => handleVote(key)}
              className={`group relative overflow-hidden rounded-xl border p-3 text-left transition-all disabled:opacity-65 ${
                isSelected
                  ? 'border-white/30 shadow-md'
                  : 'border-white/[0.08] bg-[#101319] hover:border-white/20'
              }`}
              style={
                isSelected
                  ? { backgroundColor: meta.bg, borderColor: `${meta.color}99` }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="truncate text-xs font-semibold text-[#F2F3F5]">
                    {meta.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4A853]" />
                  ) : isSelected ? (
                    <Check
                      className="h-3.5 w-3.5 stroke-[2.5]"
                      style={{ color: meta.color }}
                    />
                  ) : null}
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#E5E7EB]">
                    {summary.totalVotes > 0 ? `${pct}%` : '0%'}
                  </span>
                </div>
              </div>

              <p className="mt-1 truncate text-[10px] text-[#8C93A1]">
                {meta.description}
                {summary.totalVotes > 0 ? ` · ${count}` : ''}
              </p>

              {/* Micro Progress Bar */}
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: meta.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle Helper Prompt */}
      <p className="mt-3 text-center text-[11px] text-[#6C7280]">
        {summary.userVerdict
          ? `Your verdict: ${GAME_VERDICT_META[summary.userVerdict].label} — tap another option to change.`
          : user
            ? 'Select a category to cast your verdict.'
            : 'Sign in to cast your verdict and shape community consensus.'}
      </p>
    </section>
  );
}
