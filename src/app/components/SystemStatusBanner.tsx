'use client';

type SystemStatus =
  | 'WARMING_UP'
  | 'STABLE_GENERATION'
  | 'CHARGING_DEVICE'
  | 'SAFETY_PAUSE';

export function SystemStatusBanner({ status }: { status: SystemStatus }) {
  const cfg =
    status === 'WARMING_UP'
      ? {
          title: 'WARMING UP',
          message: 'Stabilizing temperatures and preparing to generate.',
          wrap: 'bg-amber-400/20 border-amber-200/40 text-amber-50',
          iconWrap: 'bg-amber-400/25 border-amber-200/30',
          dot: 'bg-amber-200',
          dotAnim: 'animate-pulse',
        }
      : status === 'STABLE_GENERATION'
      ? {
          title: 'STABLE GENERATION',
          message: 'Power output is stable and within normal operating range.',
          wrap: 'bg-emerald-400/20 border-emerald-200/40 text-emerald-50',
          iconWrap: 'bg-emerald-400/25 border-emerald-200/30',
          dot: 'bg-emerald-200',
          dotAnim: '',
        }
      : status === 'CHARGING_DEVICE'
      ? {
          title: 'CHARGING DEVICE',
          message: 'Energy is being routed to charge the connected device.',
          wrap: 'bg-sky-400/20 border-sky-200/40 text-sky-50',
          iconWrap: 'bg-sky-400/25 border-sky-200/30',
          dot: 'bg-sky-200',
          dotAnim: 'animate-pulse',
        }
      : {
          title: 'SAFETY PAUSE',
          message: 'System is paused for safety. Review faults and conditions.',
          wrap: 'bg-orange-400/20 border-orange-200/40 text-orange-50',
          iconWrap: 'bg-orange-400/25 border-orange-200/30',
          dot: 'bg-orange-200',
          dotAnim: 'animate-pulse',
        };

  return (
    <div className="container mx-auto px-6">
      <div
        role="status"
        className={[
          'mt-4 rounded-2xl border backdrop-blur-sm',
          'px-5 py-4 shadow-[0_10px_25px_rgba(0,0,0,0.18)]',
          'animate-[fadeInDown_180ms_ease-out]',
          cfg.wrap,
        ].join(' ')}
      >
        <div className="flex items-start gap-3">
          <div
            className={[
              'mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl border',
              cfg.iconWrap,
            ].join(' ')}
            aria-hidden="true"
          >
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-extrabold uppercase tracking-widest">
                System Status: {cfg.title}
              </p>

              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                Live
                <span className={`h-2 w-2 rounded-full ${cfg.dot} ${cfg.dotAnim}`} />
              </span>
            </div>

            <p className="mt-1 text-sm text-white/85">{cfg.message}</p>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
