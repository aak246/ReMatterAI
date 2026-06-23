'use client';

import type { ConnectionStatus } from '../types/connection';

export function ConnectionStatusPill({ status }: { status: ConnectionStatus }) {
  const cfg =
    status === 'CONNECTED'
      ? {
          label: 'CONNECTED',
          wrap: 'bg-emerald-400/40 border-emerald-200/70 text-emerald-50',
          dot: 'bg-emerald-200',
          dotAnim: '',
        }
      : status === 'DEGRADED'
      ? {
          label: 'DEGRADED',
          wrap: 'bg-lime-400/35 border-lime-200/70 text-lime-50',
          dot: 'bg-lime-200',
          dotAnim: 'animate-pulse',
        }
      : {
          label: 'DISCONNECTED',
          wrap: 'bg-red-500/40 border-red-200/70 text-red-50',
          dot: 'bg-red-200',
          dotAnim: 'animate-pulse',
        };

  return (
    <div
      className={[
        'inline-flex items-center gap-3 rounded-full border',
        'px-5 py-2.5 text-base font-extrabold uppercase tracking-widest',
        'shadow-[0_6px_18px_rgba(0,0,0,0.25)]',
        cfg.wrap,
      ].join(' ')}
      aria-label={`Connection status: ${cfg.label}`}
      title={`Connection: ${cfg.label}`}
    >
      <span
        className={[
          'h-3.5 w-3.5 rounded-full',
          'shadow-[inset_0_0_0_2px_rgba(0,0,0,0.15),0_0_0_4px_rgba(255,255,255,0.10)]',
          cfg.dot,
          cfg.dotAnim,
        ].join(' ')}
      />
      <span className="leading-none">{cfg.label}</span>
    </div>
  );
}
