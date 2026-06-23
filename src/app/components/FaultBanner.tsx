'use client';

import { useEffect, useRef, useState } from 'react';

type FaultCode = 'OVERTEMP' | 'SENSOR_DISCONNECTED';

export function FaultBanner({ fault }: { fault: FaultCode | null }) {
  const prevFault = useRef<FaultCode | null>(null);
  const [showCleared, setShowCleared] = useState(false);

  useEffect(() => {
    const wasFault = prevFault.current;
    prevFault.current = fault;

    if (wasFault && !fault) {
      setShowCleared(true);
      const t = setTimeout(() => setShowCleared(false), 2000);
      return () => clearTimeout(t);
    }
  }, [fault]);

  if (fault) {
    const cfg =
      fault === 'OVERTEMP'
        ? {
            title: 'OVERTEMP',
            message:
              'Temperature exceeded safe threshold. Check cooling and reduce load.',
            wrap: 'bg-red-500/20 border-red-300/40 text-red-50',
            iconWrap: 'bg-red-500/25 border-red-200/30',
          }
        : {
            title: 'SENSOR DISCONNECTED',
            message:
              'A sensor is not reporting data. Check wiring and reconnect the sensor.',
            wrap: 'bg-amber-400/20 border-amber-200/40 text-amber-50',
            iconWrap: 'bg-amber-400/25 border-amber-200/30',
          };

    return (
      <div className="container mx-auto px-6">
        <div
          role="alert"
          className={[
            'mt-4 rounded-2xl border backdrop-blur-sm',
            'px-5 py-4 shadow-[0_10px_25px_rgba(0,0,0,0.25)]',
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
                  d="M12 9v3m0 4h.01M10.29 3.86l-7.5 13A2 2 0 0 0 4.5 20h15a2 2 0 0 0 1.71-3.14l-7.5-13a2 2 0 0 0-3.42 0z"
                />
              </svg>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-extrabold uppercase tracking-widest">
                  Fault Detected: {cfg.title}
                </p>

                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                  Active
                  <span className="h-2 w-2 rounded-full bg-white/70 animate-pulse" />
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

  if (showCleared) {
    return (
      <div className="container mx-auto px-6">
        <div
          role="status"
          className={[
            'mt-4 rounded-2xl border backdrop-blur-sm',
            'px-5 py-4 shadow-[0_10px_25px_rgba(0,0,0,0.20)]',
            'bg-emerald-400/25 border-emerald-200/50 text-emerald-50',
            'animate-[fadeInDown_180ms_ease-out]',
          ].join(' ')}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200/40 bg-emerald-400/20"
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
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold uppercase tracking-widest">
                Fault cleared
              </p>
              <p className="mt-1 text-sm text-white/85">
                System returned to normal monitoring.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
