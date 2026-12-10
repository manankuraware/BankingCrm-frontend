import React from 'react';
import { motion } from 'framer-motion';
import { Check, XCircle, Clock } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Multi-tier animated horizontal progress tracker.
 * Supports Customer (4 steps), General RM (5 steps + dates), and Vertical RM (5 numbered steps).
 */
export function LiveProgressTracker({
  steps,
  currentIndex,
  isRejected = false,
  variant = 'customer', // 'customer' | 'general' | 'vertical'
  liveNote,
}) {
  const safeIndex = Math.max(0, Math.min(currentIndex, steps.length - 1));
  const progressPct =
    steps.length > 1 ? (safeIndex / (steps.length - 1)) * 100 : 0;

  return (
    <div className="w-full">
      <div className="relative flex items-start justify-between px-2 pt-2 pb-1">
        {/* Background track */}
        <div className="absolute top-[22px] right-8 left-8 h-1 rounded-full bg-slate-200" />

        {/* Animated active track */}
        <motion.div
          initial={false}
          animate={{ width: `calc(${progressPct}% - 0px)` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          className={cn(
            'absolute top-[22px] left-8 h-1 rounded-full',
            isRejected
              ? 'bg-gradient-to-r from-orange-500 to-rose-500'
              : 'bg-gradient-to-r from-orange-500 via-amber-500 to-emerald-500'
          )}
          style={{ maxWidth: 'calc(100% - 4rem)' }}
        />

        {steps.map((step, idx) => {
          const isCompleted =
            idx < safeIndex ||
            (idx === safeIndex && idx === steps.length - 1 && !isRejected);
          const isCurrent = idx === safeIndex;
          const isDeclinedStep = isRejected && idx === steps.length - 1;

          return (
            <div
              key={step.label}
              className="relative z-10 flex flex-1 flex-col items-center text-center"
            >
              <motion.div
                initial={false}
                animate={{ scale: isCurrent ? 1.08 : 1 }}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors',
                  isDeclinedStep
                    ? 'border-rose-500 bg-rose-500 text-white shadow-sm shadow-rose-500/30'
                    : isCompleted
                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs'
                    : isCurrent
                    ? 'border-orange-600 bg-orange-600 text-white ring-4 ring-orange-100'
                    : 'border-slate-300 bg-white text-slate-500'
                )}
              >
                {isDeclinedStep ? (
                  <XCircle className="h-4 w-4" />
                ) : isCompleted ? (
                  <Check className="h-4 w-4 stroke-[2.5]" />
                ) : variant === 'vertical' ? (
                  idx + 1
                ) : isCurrent ? (
                  <Clock className="h-3.5 w-3.5 animate-pulse" />
                ) : (
                  idx + 1
                )}
              </motion.div>

              <span
                className={cn(
                  'mt-2 max-w-[120px] text-[11px] font-semibold tracking-tight sm:text-xs',
                  isDeclinedStep
                    ? 'text-rose-700'
                    : isCurrent
                    ? 'text-orange-700'
                    : isCompleted
                    ? 'text-slate-800'
                    : 'text-slate-400'
                )}
              >
                {variant === 'vertical' ? `${idx + 1}. ${step.label}` : step.label}
              </span>

              {step.date && (
                <span className="mt-0.5 font-mono text-[10px] text-slate-400">
                  [{step.date}]
                </span>
              )}
            </div>
          );
        })}
      </div>

      {liveNote && (
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {liveNote}
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Zero-reload Redux sync
          </span>
        </div>
      )}
    </div>
  );
}
