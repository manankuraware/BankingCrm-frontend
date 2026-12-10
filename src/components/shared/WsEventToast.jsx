import React from 'react';
import { useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Radio } from 'lucide-react';
import { formatTime } from '../../lib/utils';

export function WsEventToast() {
  const wsEvents = useSelector((state) => state.crm.wsEvents);

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      <AnimatePresence>
        {wsEvents.slice(0, 3).map((ev) => (
          <motion.div
            key={ev.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="pointer-events-auto rounded-2xl border border-orange-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-md"
          >
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                <Radio className="h-4 w-4 animate-pulse" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {ev.title}
                  </p>
                  <span className="font-mono text-[10px] text-slate-400">
                    {formatTime(ev.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{ev.message}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
