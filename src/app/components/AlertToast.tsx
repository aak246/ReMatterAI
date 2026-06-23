'use client';

import { useEffect, useRef, useState } from 'react';
import { AppEvent, EventSeverity, useEventLog } from '../hooks/useEventLog';

// ─── per-severity styling ───────────────────────────────────────────
const SEV: Record<EventSeverity, { wrap: string; iconWrap: string; dot: string; label: string }> = {
  CRITICAL: {
    wrap: 'bg-red-500/20 border-red-300/40 text-red-50',
    iconWrap: 'bg-red-500/25 border-red-200/30',
    dot: 'bg-red-400 animate-pulse',
    label: 'bg-red-500/30 text-red-200',
  },
  WARNING: {
    wrap: 'bg-amber-400/20 border-amber-200/40 text-amber-50',
    iconWrap: 'bg-amber-400/25 border-amber-200/30',
    dot: 'bg-amber-300',
    label: 'bg-amber-400/30 text-amber-200',
  },
  INFO: {
    wrap: 'bg-white/10 border-white/20 text-white',
    iconWrap: 'bg-white/15 border-white/20',
    dot: 'bg-emerald-400',
    label: 'bg-white/15 text-white/70',
  },
};

// CRITICAL: must be dismissed manually; others auto-dismiss
const AUTO_MS: Record<EventSeverity, number | null> = {
  CRITICAL: null,
  WARNING: 8_000,
  INFO: 4_500,
};

// ─── single toast ───────────────────────────────────────────────────
function Toast({ event, onDismiss }: { event: AppEvent; onDismiss: () => void }) {
  const cfg = SEV[event.severity];
  return (
    <div
      role="alert"
      className={[
        'w-80 rounded-2xl border backdrop-blur-sm',
        'px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.35)]',
        'animate-[toastIn_200ms_ease-out]',
        cfg.wrap,
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        {/* icon */}
        <div
          className={[
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border',
            cfg.iconWrap,
          ].join(' ')}
          aria-hidden="true"
        >
          <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
        </div>

        {/* content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest ${cfg.label}`}
            >
              {event.severity}
            </span>
            <button
              onClick={onDismiss}
              aria-label="Dismiss"
              className="text-white/40 hover:text-white/90 text-sm leading-none transition"
            >
              ✕
            </button>
          </div>

          <p className="mt-1.5 text-xs font-bold">{event.type.replace(/_/g, ' ')}</p>
          <p className="mt-0.5 text-[11px] text-white/75 leading-snug">{event.message}</p>

          <p className="mt-1.5 text-[10px] text-white/40 tabular-nums">
            {new Date(event.timestamp).toLocaleTimeString()}
            {event.runId ? ` · Run ${event.runId}` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── toast stack ────────────────────────────────────────────────────
export function AlertToast() {
  const events = useEventLog();
  const seenRef = useRef<Set<string>>(new Set());
  const [stack, setStack] = useState<AppEvent[]>([]);

  // Pick up new events as they arrive
  useEffect(() => {
    const fresh = events.filter((e) => !seenRef.current.has(e.id));
    if (fresh.length === 0) return;

    fresh.forEach((e) => {
      seenRef.current.add(e.id);

      // Append to visible stack (max 4)
      setStack((prev) => [e, ...prev].slice(0, 4));

      // Schedule auto-dismiss
      const ms = AUTO_MS[e.severity];
      if (ms != null) {
        setTimeout(() => dismiss(e.id), ms);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  function dismiss(id: string) {
    setStack((prev) => prev.filter((e) => e.id !== id));
  }

  if (stack.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-6 right-6 z-[55] flex flex-col-reverse gap-2">
        {stack.map((e) => (
          <Toast key={e.id} event={e} onDismiss={() => dismiss(e.id)} />
        ))}
      </div>

      <style jsx global>{`
        @keyframes toastIn {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </>
  );
}
