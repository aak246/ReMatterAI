'use client';

import Link from 'next/link';
import { AppEvent, EventSeverity, useEventLog } from '../hooks/useEventLog';

// ─── severity badge styles ──────────────────────────────────────────
const SEV_BADGE: Record<EventSeverity, string> = {
  CRITICAL: 'bg-red-500/20 text-red-300 border-red-400/30',
  WARNING:  'bg-amber-400/20 text-amber-300 border-amber-400/30',
  INFO:     'bg-white/10 text-white/60 border-white/20',
};

// ─── row left-accent ───────────────────────────────────────────────
const SEV_ACCENT: Record<EventSeverity, string> = {
  CRITICAL: 'border-l-red-400',
  WARNING:  'border-l-amber-400',
  INFO:     'border-l-white/20',
};

function fmtTs(ts: number) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function EventRow({ event }: { event: AppEvent }) {
  const badge = SEV_BADGE[event.severity];
  const accent = SEV_ACCENT[event.severity];

  return (
    <div
      className={[
        'flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3',
        'border-l-2 hover:bg-white/5 transition-colors',
        accent,
      ].join(' ')}
    >
      {/* severity pill */}
      <span
        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest ${badge}`}
      >
        {event.severity}
      </span>

      {/* type + message */}
      <span className="min-w-0 flex-1">
        <span className="text-white text-xs font-bold">
          {event.type.replace(/_/g, ' ')}
        </span>
        <span className="ml-2 text-white/55 text-xs">{event.message}</span>
      </span>

      {/* run link */}
      {event.runId && (
        <Link
          href={`/runs/${event.runId}`}
          className="shrink-0 rounded-lg border border-rematter-orange/30 bg-rematter-orange/10
                     px-2 py-0.5 text-[10px] font-bold text-rematter-orange
                     hover:bg-rematter-orange/20 transition"
        >
          Run {event.runId}
        </Link>
      )}

      {/* timestamp */}
      <span className="shrink-0 text-[10px] text-white/35 tabular-nums">
        {fmtTs(event.timestamp)}
      </span>
    </div>
  );
}

// ─── main component ─────────────────────────────────────────────────
export function EventLog({ runId }: { runId?: string }) {
  const all = useEventLog();
  const events: AppEvent[] = runId
    ? all.filter((e) => e.runId === runId)
    : all;

  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl overflow-hidden">
      {/* header row */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-3 text-[10px] font-extrabold uppercase tracking-widest text-white/40">
          <span className="w-16">Severity</span>
          <span>Event</span>
        </div>
        <div className="flex items-center gap-6 text-[10px] font-extrabold uppercase tracking-widest text-white/40">
          <span>Run</span>
          <span>Time</span>
        </div>
      </div>

      {events.length === 0 ? (
        <p className="px-5 py-10 text-center text-white/35 text-sm">
          No events yet — they will appear here in real time.
        </p>
      ) : (
        <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
          {events.map((e) => (
            <EventRow key={e.id} event={e} />
          ))}
        </div>
      )}
    </div>
  );
}
