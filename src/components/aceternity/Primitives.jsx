import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

/**
 * Aceternity-inspired SpotlightCard: subtle cursor-tracking radial highlight
 * over a crisp glass/white card surface.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(234, 88, 12, 0.08)',
  ...props
}) {
  const divRef = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-6px_rgba(15,23,42,0.05)] backdrop-blur-sm transition-shadow duration-200 hover:shadow-[0_4px_16px_rgba(234,88,12,0.08),0_12px_28px_-6px_rgba(15,23,42,0.08)]',
        className
      )}
      {...props}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(480px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 45%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * Aceternity-inspired soft dot-grid + warm orange/amber pastel gradient aura.
 */
export function BackgroundAura({ children, className }) {
  return (
    <div className={cn('relative min-h-screen w-full overflow-x-hidden bg-slate-50', className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.25) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 right-[-8%] z-0 h-[520px] w-[520px] rounded-full bg-gradient-to-br from-orange-200/45 via-amber-100/40 to-rose-100/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-[-15%] left-[-6%] z-0 h-[440px] w-[440px] rounded-full bg-gradient-to-tr from-orange-100/50 via-amber-100/35 to-rose-100/35 blur-3xl"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * Aceternity-inspired AnimatedTabs with shared Framer Motion layoutId indicator.
 */
export function AnimatedTabs({ tabs, activeTab, onChange, layoutId = 'active-tab', className }) {
  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 backdrop-blur-sm',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
              isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                className="absolute inset-0 rounded-lg bg-white shadow-xs ring-1 ring-slate-200/70"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none',
                    isActive
                      ? 'bg-orange-600 text-white'
                      : 'bg-slate-200/80 text-slate-700'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Aceternity-inspired ShimmerButton for primary actions.
 */
export function ShimmerButton({ children, className, disabled, ...props }) {
  return (
    <button
      disabled={disabled}
      className={cn(
        'group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-orange-600 via-orange-600 to-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-600/20 transition-all hover:from-orange-700 hover:to-amber-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      <span className="animate-shimmer pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100" />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
}

/**
 * Aceternity-inspired BentoGrid container.
 */
export function BentoGrid({ children, className }) {
  return (
    <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-12', className)}>
      {children}
    </div>
  );
}

/**
 * Live WebSocket synchronization indicator pill.
 */
export function LivePulseBadge({ label = 'WebSocket Live', sublabel }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-xs font-medium text-emerald-700">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span>{label}</span>
      {sublabel && <span className="text-emerald-600/80">• {sublabel}</span>}
    </div>
  );
}

export function StatusPill({ status, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    blue: 'bg-orange-50 text-orange-700 border-orange-200',
    indigo: 'bg-amber-50 text-amber-800 border-amber-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        tones[tone] || tones.slate
      )}
    >
      {status}
    </span>
  );
}
