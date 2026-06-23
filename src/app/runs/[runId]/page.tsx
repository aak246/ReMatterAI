'use client';

import Link from 'next/link';
import { EventLog } from '../../components/EventLog';
import { useEventLog, AppEvent } from '../../hooks/useEventLog';

function downloadCsv(events: AppEvent[], runId: string) {
  const header = 'Timestamp,Severity,Type,Message,Run ID';
  const rows = events.map((e) => {
    const ts = new Date(e.timestamp).toISOString();
    // Escape double-quotes inside fields for clean Excel import
    const msg = `"${e.message.replace(/"/g, '""')}"`;
    const type = `"${e.type.replace(/"/g, '""')}"`;
    return `${ts},${e.severity},${type},${msg},${e.runId ?? ''}`;
  });
  const csv = [header, ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `run-${runId}-events.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function RunDetailPage({ params }: { params: { runId: string } }) {
  const { runId } = params;
  const allEvents = useEventLog();
  const runEvents = allEvents.filter((e) => e.runId === runId);

  const criticalCount = runEvents.filter((e) => e.severity === 'CRITICAL').length;
  const warningCount  = runEvents.filter((e) => e.severity === 'WARNING').length;
  const infoCount     = runEvents.filter((e) => e.severity === 'INFO').length;

  const started = runEvents.length
    ? new Date(runEvents[runEvents.length - 1].timestamp).toLocaleString()
    : null;
  const ended = runEvents.length
    ? new Date(runEvents[0].timestamp).toLocaleString()
    : null;

  return (
    <main className="min-h-screen bg-rematter-green text-white">
      {/* ── header ── */}
      <header className="bg-rematter-green/40 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 py-3 flex items-center gap-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 text-white/60 hover:text-white text-sm font-medium transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Dashboard
          </Link>

          <span className="text-white/20">/</span>

          <div className="flex items-center gap-2">
            <span className="text-white/50 text-sm">Run</span>
            <span className="font-bold text-white font-mono">{runId}</span>
          </div>

          <div className="ml-auto">
            <button
              onClick={() => downloadCsv(runEvents, runId)}
              disabled={runEvents.length === 0}
              className="flex items-center gap-1.5 rounded-lg border border-rematter-orange/30
                         bg-rematter-orange/10 px-3 py-1.5 text-xs font-bold text-rematter-orange
                         hover:bg-rematter-orange/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-4 py-6 space-y-6">
        {/* ── stat cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Total Events" value={String(runEvents.length)} accent="bg-rematter-orange" />
          <StatCard label="Critical"     value={String(criticalCount)} accent="bg-red-500" />
          <StatCard label="Warnings"     value={String(warningCount)}  accent="bg-amber-500" />
          <StatCard label="Info"         value={String(infoCount)}     accent="bg-white/20" />
        </div>

        {/* ── time range ── */}
        {started && (
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-5 py-4 flex flex-wrap gap-6 text-sm">
            <div>
              <p className="text-white/40 text-xs font-bold uppercase tracking-widest mb-0.5">Started</p>
              <p className="text-white font-semibold tabular-nums">{started}</p>
            </div>
            <div>
              <p className="text-white/40 text-xs font-bold uppercase tracking-widest mb-0.5">Last Event</p>
              <p className="text-white font-semibold tabular-nums">{ended}</p>
            </div>
          </div>
        )}

        {/* ── event log ── */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange mb-3">
            Event Log · Run {runId}
          </h2>
          <EventLog runId={runId} />
        </div>
      </div>
    </main>
  );
}

// ─── small stat card ───────────────────────────────────────────────
function StatCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
      <div className={`w-8 h-8 ${accent} rounded-lg flex items-center justify-center mb-2`}>
        <span className="text-white font-bold text-xs">{value}</span>
      </div>
      <p className="text-white/50 text-xs font-medium uppercase tracking-wide">{label}</p>
      <p className="text-white text-2xl font-bold leading-none mt-1">{value}</p>
    </div>
  );
}
